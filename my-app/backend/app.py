import csv
import io
import math
import re
import statistics
from collections import Counter
from datetime import datetime
from pathlib import Path
from tempfile import NamedTemporaryFile

import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

try:
    import pyedflib
except ImportError:  # pragma: no cover - depends on local runtime installation
    pyedflib = None


SUPPORTED_DELIMITED_EXTENSIONS = {".tsv", ".csv"}
SUPPORTED_BINARY_EXTENSIONS = {".edf", ".bdf"}
TIME_COLUMN_NAMES = {"time", "timestamp", "seconds", "second", "sec", "t"}
MAX_PLOTTED_POINTS = 1500
BAND_RANGES = {
    "delta": (0.5, 4.0),
    "theta": (4.0, 8.0),
    "alpha": (8.0, 13.0),
    "beta": (13.0, 30.0),
    "gamma": (30.0, 45.0),
}
BAND_LABELS = {
    "delta": "Delta",
    "theta": "Theta",
    "alpha": "Alpha",
    "beta": "Beta",
    "gamma": "Gamma",
}

app = FastAPI(title="NeuroPredict Upload API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def is_numeric(value: str) -> bool:
    try:
        float(value)
        return True
    except (TypeError, ValueError):
        return False


def clamp(value: float, minimum: float, maximum: float) -> float:
    return max(minimum, min(maximum, value))


def slugify(label: str, index: int) -> str:
    normalized = re.sub(r"[^a-z0-9]+", "_", label.strip().lower()).strip("_")
    return normalized or f"channel_{index + 1}"


def infer_delimiter(file_name: str, sample: str) -> str:
    suffix = Path(file_name).suffix.lower()
    if suffix == ".tsv":
        return "\t"
    if suffix == ".csv":
        return ","

    try:
        dialect = csv.Sniffer().sniff(sample, delimiters="\t,;")
        return dialect.delimiter
    except csv.Error:
        return "\t"


def parse_rows(text: str, delimiter: str) -> list[list[str]]:
    reader = csv.reader(io.StringIO(text), delimiter=delimiter)
    rows: list[list[str]] = []
    for row in reader:
        cleaned = [cell.strip() for cell in row]
        if any(cleaned):
            rows.append(cleaned)
    return rows


def sanitize_signal(signal: np.ndarray) -> np.ndarray:
    values = np.asarray(signal, dtype=float).flatten()
    if values.size == 0:
        return values

    finite_values = values[np.isfinite(values)]
    fill_value = float(np.mean(finite_values)) if finite_values.size else 0.0
    return np.nan_to_num(values, nan=fill_value, posinf=fill_value, neginf=fill_value)


def choose_plot_indices(total_samples: int) -> np.ndarray:
    if total_samples <= MAX_PLOTTED_POINTS:
        return np.arange(total_samples)

    return np.unique(
        np.linspace(0, total_samples - 1, num=MAX_PLOTTED_POINTS, dtype=int),
    )


def compute_signal_quality(channel_arrays: list[np.ndarray]) -> dict[str, float]:
    if not channel_arrays:
        return {"artifactLevelPercent": 0.0, "signalToNoiseDb": 0.0}

    signal_values = np.concatenate(channel_arrays)
    delta_values = np.concatenate([np.abs(np.diff(channel)) for channel in channel_arrays if channel.size > 1])

    if signal_values.size < 2 or delta_values.size < 2:
        return {"artifactLevelPercent": 0.0, "signalToNoiseDb": 0.0}

    signal_std = float(np.std(signal_values)) or 1.0
    noise_std = float(np.std(delta_values)) or 1.0
    median_delta = float(np.median(delta_values)) or 0.0
    threshold = median_delta * 4 if median_delta else float(np.max(delta_values))
    artifact_level = round(float(np.mean(delta_values > threshold) * 100), 1)
    signal_to_noise = round(20 * math.log10(max(signal_std / noise_std, 1e-6)), 1)

    return {
        "artifactLevelPercent": max(0.0, artifact_level),
        "signalToNoiseDb": signal_to_noise,
    }


def find_peak_frequency(freqs: np.ndarray, spectrum: np.ndarray, low: float, high: float) -> float:
    mask = (freqs >= low) & (freqs <= high)
    if not np.any(mask):
        return 0.0

    band_freqs = freqs[mask]
    band_power = spectrum[mask]
    if band_power.size == 0 or np.allclose(band_power, 0):
        return 0.0

    return round(float(band_freqs[int(np.argmax(band_power))]), 2)


def compute_channel_metrics(signal: np.ndarray, sample_rate_hz: float) -> dict:
    centered = signal - np.mean(signal)
    if centered.size < 4 or sample_rate_hz <= 0:
        zero_band_powers = {band: 0.0 for band in BAND_RANGES}
        return {
            "bandPowers": zero_band_powers,
            "dominantFrequencyHz": 0.0,
            "alphaPeakFrequencyHz": 0.0,
            "rmsAmplitudeUv": round(float(np.sqrt(np.mean(centered ** 2))), 2),
        }

    spectrum = np.abs(np.fft.rfft(centered)) ** 2
    freqs = np.fft.rfftfreq(centered.size, d=1 / sample_rate_hz)
    valid_mask = (freqs >= 0.5) & (freqs <= 45)
    valid_spectrum = spectrum[valid_mask]
    valid_freqs = freqs[valid_mask]
    total_power = float(np.sum(valid_spectrum)) or 1.0

    band_powers: dict[str, float] = {}
    for band_name, (low, high) in BAND_RANGES.items():
        band_mask = (valid_freqs >= low) & (valid_freqs < high)
        band_power = float(np.sum(valid_spectrum[band_mask]))
        band_powers[band_name] = round((band_power / total_power) * 100, 2)

    dominant_frequency = find_peak_frequency(valid_freqs, valid_spectrum, 1.0, 40.0)
    alpha_peak = find_peak_frequency(valid_freqs, valid_spectrum, 8.0, 13.0)

    return {
        "bandPowers": band_powers,
        "dominantFrequencyHz": dominant_frequency,
        "alphaPeakFrequencyHz": alpha_peak,
        "rmsAmplitudeUv": round(float(np.sqrt(np.mean(centered ** 2))), 2),
    }


def cleaned_channel_name(label: str) -> str:
    return re.sub(r"[^a-z0-9]", "", label.lower())


def compute_hemispheric_asymmetry(channel_metrics: list[dict]) -> float:
    metrics_by_label = {
        cleaned_channel_name(metric["label"]): metric
        for metric in channel_metrics
    }
    pair_scores: list[float] = []
    seen_pairs: set[tuple[str, str]] = set()

    for raw_label, metric in metrics_by_label.items():
        match = re.match(r"([a-z]+)(\d+)$", raw_label)
        if not match:
            continue

        prefix, index_text = match.groups()
        index_value = int(index_text)
        if index_value % 2 == 0:
            paired_index = index_value - 1
        else:
            paired_index = index_value + 1

        pair_label = f"{prefix}{paired_index}"
        if pair_label not in metrics_by_label:
            continue

        pair_key = tuple(sorted((raw_label, pair_label)))
        if pair_key in seen_pairs:
            continue
        seen_pairs.add(pair_key)

        first_power = (
            metric["bandPowers"]["alpha"]
            + metric["bandPowers"]["beta"]
        )
        second_power = (
            metrics_by_label[pair_label]["bandPowers"]["alpha"]
            + metrics_by_label[pair_label]["bandPowers"]["beta"]
        )
        baseline = max((first_power + second_power) / 2, 0.1)
        pair_scores.append(abs(first_power - second_power) / baseline * 100)

    if not pair_scores:
        return 0.0

    return round(float(np.mean(pair_scores)), 1)


def tone_for_metric(value: float, warning_threshold: float, critical_threshold: float) -> str:
    if value >= critical_threshold:
        return "amber"
    if value >= warning_threshold:
        return "blue"
    return "green"


def build_primary_pattern(
    theta_beta_ratio: float,
    alpha_peak_hz: float,
    beta_share_percent: float,
    asymmetry_percent: float,
) -> tuple[str, str]:
    if theta_beta_ratio >= 1.8 and alpha_peak_hz < 9.5:
        return (
            "Elevated theta/beta activity",
            "The uploaded recording is weighted toward slower rhythms with a reduced alpha peak.",
        )
    if asymmetry_percent >= 12:
        return (
            "Hemispheric asymmetry",
            "Left and right paired channels diverge more than expected in their alpha and beta content.",
        )
    if beta_share_percent < 15:
        return (
            "Reduced beta power",
            "Faster beta activity is relatively suppressed compared with the rest of the spectrum.",
        )
    if alpha_peak_hz < 9.5:
        return (
            "Slowed alpha peak",
            "The dominant resting alpha activity sits below the typical adult resting range.",
        )
    return (
        "Stable background rhythm",
        "Band power remains relatively balanced with a preserved alpha peak and limited asymmetry.",
    )


def compute_stage(deviation_score: int) -> tuple[str, str]:
    if deviation_score < 25:
        return (
            "Minimal deviation",
            "Uploaded EEG features stay close to a balanced resting spectrum.",
        )
    if deviation_score < 50:
        return (
            "Mild deviation",
            "The spectrum shows small departures from a stable resting background.",
        )
    if deviation_score < 75:
        return (
            "Moderate deviation",
            "Multiple rhythm features move away from baseline and merit a closer review.",
        )
    return (
        "Pronounced deviation",
        "The uploaded channels show strong slowing, asymmetry, or beta reduction across the recording.",
    )


def compute_analysis(channel_labels: list[str], channel_arrays: list[np.ndarray], sample_rate_hz: float) -> dict:
    channel_metrics: list[dict] = []
    for label, signal in zip(channel_labels, channel_arrays):
        metrics = compute_channel_metrics(signal, sample_rate_hz)
        channel_metrics.append({"label": label, **metrics})

    band_averages = {
        band: round(
            statistics.mean(metric["bandPowers"][band] for metric in channel_metrics),
            2,
        )
        for band in BAND_RANGES
    }
    dominant_frequency = round(
        statistics.mean(metric["dominantFrequencyHz"] for metric in channel_metrics),
        2,
    )
    alpha_peak_hz = round(
        statistics.mean(metric["alphaPeakFrequencyHz"] for metric in channel_metrics),
        2,
    )
    theta_beta_ratio = round(
        band_averages["theta"] / max(band_averages["beta"], 0.1),
        2,
    )
    asymmetry_percent = compute_hemispheric_asymmetry(channel_metrics)
    beta_share_percent = band_averages["beta"]

    theta_index = clamp((theta_beta_ratio - 1.15) / 1.6, 0.0, 1.0)
    slowing_index = clamp((10.0 - alpha_peak_hz) / 2.5, 0.0, 1.0)
    asymmetry_index = clamp(asymmetry_percent / 25.0, 0.0, 1.0)
    beta_index = clamp((18.0 - beta_share_percent) / 10.0, 0.0, 1.0)

    confidence_percent = round(
        clamp(55 + theta_index * 18 + slowing_index * 14 + asymmetry_index * 8 + beta_index * 6, 55, 96),
        1,
    )
    deviation_score = int(
        round(
            clamp(
                18
                + theta_index * 34
                + slowing_index * 24
                + asymmetry_index * 14
                + beta_index * 10,
                0,
                100,
            ),
        ),
    )

    primary_pattern, primary_summary = build_primary_pattern(
        theta_beta_ratio,
        alpha_peak_hz,
        beta_share_percent,
        asymmetry_percent,
    )
    stage_label, stage_description = compute_stage(deviation_score)

    indicators: list[str] = []
    if theta_beta_ratio >= 1.6:
        indicators.append(f"Theta/beta ratio is {theta_beta_ratio:.2f}, showing extra slow-wave weight.")
    if alpha_peak_hz < 9.5:
        indicators.append(f"Alpha peak is {alpha_peak_hz:.2f} Hz, slower than a typical resting rhythm.")
    if beta_share_percent < 15:
        indicators.append(f"Beta power contributes {beta_share_percent:.1f}% of total spectral energy.")
    if asymmetry_percent >= 10:
        indicators.append(f"Paired hemispheric channels differ by {asymmetry_percent:.1f}% in alpha/beta content.")
    if not indicators:
        indicators.append("Spectral band balance remains close to a stable resting-state profile.")
        indicators.append(f"Dominant frequency centers near {dominant_frequency:.2f} Hz.")

    secondary_findings = [
        {
            "label": "Theta/Beta Ratio",
            "valueText": f"{theta_beta_ratio:.2f}",
            "tone": tone_for_metric(theta_beta_ratio, 1.4, 1.8),
        },
        {
            "label": "Alpha Peak",
            "valueText": f"{alpha_peak_hz:.2f} Hz",
            "tone": "amber" if alpha_peak_hz < 9.0 else "blue" if alpha_peak_hz < 10.0 else "green",
        },
        {
            "label": "Beta Power Share",
            "valueText": f"{beta_share_percent:.1f}%",
            "tone": "amber" if beta_share_percent < 12 else "blue" if beta_share_percent < 16 else "green",
        },
        {
            "label": "Hemispheric Asymmetry",
            "valueText": f"{asymmetry_percent:.1f}%",
            "tone": tone_for_metric(asymmetry_percent, 8, 14),
        },
    ]

    band_powers = [
        {
            "band": band,
            "label": BAND_LABELS[band],
            "sharePercent": band_averages[band],
        }
        for band in BAND_RANGES
    ]

    return {
        "primaryPattern": primary_pattern,
        "confidencePercent": confidence_percent,
        "summary": primary_summary,
        "indicators": indicators,
        "secondaryFindings": secondary_findings,
        "stageLabel": stage_label,
        "stageProgressPercent": deviation_score,
        "stageDescription": stage_description,
        "bandPowers": band_powers,
        "metrics": {
            "dominantFrequencyHz": dominant_frequency,
            "alphaPeakFrequencyHz": alpha_peak_hz,
            "thetaBetaRatio": theta_beta_ratio,
            "hemisphericAsymmetryPercent": asymmetry_percent,
            "betaPowerSharePercent": beta_share_percent,
        },
    }


def build_payload(
    file_name: str,
    source_format: str,
    channel_labels: list[str],
    channel_arrays: list[np.ndarray],
    sample_rate_hz: float,
    time_values: np.ndarray | None = None,
) -> dict:
    valid_channels = [
        (label.strip() or f"Channel {index + 1}", sanitize_signal(signal))
        for index, (label, signal) in enumerate(zip(channel_labels, channel_arrays))
        if sanitize_signal(signal).size >= 2
    ]
    if not valid_channels:
        raise HTTPException(status_code=400, detail="The upload does not contain usable EEG samples.")

    minimum_length = min(signal.size for _, signal in valid_channels)
    normalized_labels = [label for label, _ in valid_channels]
    normalized_arrays = [signal[:minimum_length] for _, signal in valid_channels]

    if time_values is not None and time_values.size >= minimum_length:
        normalized_times = np.asarray(time_values[:minimum_length], dtype=float)
        normalized_times = normalized_times - normalized_times[0]
        deltas = np.diff(normalized_times)
        valid_deltas = deltas[deltas > 0]
        if valid_deltas.size:
            sample_rate_hz = round(float(1 / np.median(valid_deltas)), 2)
        else:
            normalized_times = np.arange(minimum_length) / max(sample_rate_hz, 1.0)
    else:
        normalized_times = np.arange(minimum_length) / max(sample_rate_hz, 1.0)

    plot_indices = choose_plot_indices(minimum_length)
    channel_keys: list[str] = []
    used_keys: set[str] = set()
    channels: list[dict[str, str]] = []
    for index, label in enumerate(normalized_labels):
        base_key = slugify(label, index)
        key = base_key
        suffix_index = 2
        while key in used_keys:
            key = f"{base_key}_{suffix_index}"
            suffix_index += 1
        used_keys.add(key)
        channel_keys.append(key)
        channels.append({"key": key, "label": label})

    points: list[dict[str, float]] = []
    for plotted_index in plot_indices:
        point = {"time": round(float(normalized_times[plotted_index]), 6)}
        for channel_key, signal in zip(channel_keys, normalized_arrays):
            point[channel_key] = round(float(signal[plotted_index]), 6)
        points.append(point)

    duration_seconds = round(float(normalized_times[-1] - normalized_times[0]), 2)
    if duration_seconds <= 0:
        duration_seconds = round(float((minimum_length - 1) / max(sample_rate_hz, 1.0)), 2)

    signal_quality = compute_signal_quality(normalized_arrays)
    analysis = compute_analysis(normalized_labels, normalized_arrays, sample_rate_hz)

    return {
        "fileName": file_name,
        "analyzedAt": datetime.utcnow().isoformat() + "Z",
        "channels": channels,
        "points": points,
        "summary": {
            "durationSeconds": duration_seconds,
            "sampleRateHz": round(float(sample_rate_hz), 2),
            "sampleCount": minimum_length,
            "plottedSampleCount": int(plot_indices.size),
            "channelCount": len(channels),
            "sourceFormat": source_format.upper(),
        },
        "signalQuality": signal_quality,
        "analysis": analysis,
    }


def parse_delimited_upload(file_name: str, raw_bytes: bytes) -> dict:
    try:
        text = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError as error:
        raise HTTPException(status_code=400, detail="The uploaded file must be UTF-8 text.") from error

    if not text.strip():
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")

    sample = "\n".join(text.splitlines()[:5])
    delimiter = infer_delimiter(file_name, sample)
    rows = parse_rows(text, delimiter)
    if len(rows) < 2:
        raise HTTPException(status_code=400, detail="The file needs a header row and at least one data row.")

    header_row = rows[0]
    has_header = any(not is_numeric(cell) for cell in header_row)
    if has_header:
        headers = header_row
        data_rows = rows[1:]
    else:
        headers = [f"column_{index + 1}" for index in range(len(header_row))]
        data_rows = rows

    if not data_rows:
        raise HTTPException(status_code=400, detail="No data rows were found in the upload.")

    numeric_columns: list[int] = []
    for column_index in range(len(headers)):
        column_values = [row[column_index] for row in data_rows if column_index < len(row) and row[column_index] != ""]
        if column_values and all(is_numeric(value) for value in column_values):
            numeric_columns.append(column_index)

    if not numeric_columns:
        raise HTTPException(status_code=400, detail="No numeric EEG channels were found in the file.")

    time_index = next(
        (index for index, header in enumerate(headers) if header.strip().lower() in TIME_COLUMN_NAMES),
        None,
    )
    if time_index is None and numeric_columns:
        first_numeric = numeric_columns[0]
        candidate_values = [float(row[first_numeric]) for row in data_rows if first_numeric < len(row) and is_numeric(row[first_numeric])]
        if len(candidate_values) > 1 and all(
            candidate_values[index] > candidate_values[index - 1]
            for index in range(1, len(candidate_values))
        ):
            time_index = first_numeric

    channel_indices = [index for index in numeric_columns if index != time_index]
    if not channel_indices:
        raise HTTPException(
            status_code=400,
            detail="The upload needs at least one numeric channel column in addition to time.",
        )

    column_values: dict[int, list[float]] = {index: [] for index in channel_indices}
    time_values: list[float] = []
    for row_index, row in enumerate(data_rows):
        if any(index >= len(row) or not is_numeric(row[index]) for index in channel_indices):
            continue

        for index in channel_indices:
            column_values[index].append(float(row[index]))

        if time_index is not None and time_index < len(row) and is_numeric(row[time_index]):
            time_values.append(float(row[time_index]))
        else:
            time_values.append(row_index / 256.0)

    if len(time_values) < 2:
        raise HTTPException(status_code=400, detail="At least two valid EEG samples are required.")

    inferred_sample_rate = 256.0
    if len(time_values) > 1:
        time_deltas = np.diff(np.asarray(time_values, dtype=float))
        valid_deltas = time_deltas[time_deltas > 0]
        if valid_deltas.size:
            inferred_sample_rate = round(float(1 / np.median(valid_deltas)), 2)

    return build_payload(
        file_name=file_name,
        source_format=Path(file_name).suffix.replace(".", "") or "TSV",
        channel_labels=[headers[index].strip() or f"Channel {index + 1}" for index in channel_indices],
        channel_arrays=[np.asarray(column_values[index], dtype=float) for index in channel_indices],
        sample_rate_hz=inferred_sample_rate,
        time_values=np.asarray(time_values, dtype=float),
    )


def parse_edf_bdf_upload(file_name: str, raw_bytes: bytes) -> dict:
    if pyedflib is None:
        raise HTTPException(
            status_code=500,
            detail="EDF/BDF parsing requires pyEDFlib. Install backend dependencies and retry.",
        )

    suffix = Path(file_name).suffix.lower()
    with NamedTemporaryFile(suffix=suffix, delete=True) as temporary_file:
        temporary_file.write(raw_bytes)
        temporary_file.flush()

        reader = pyedflib.EdfReader(temporary_file.name)
        try:
            signal_count = reader.signals_in_file
            labels = reader.getSignalLabels()
            channels: list[tuple[str, float, np.ndarray]] = []
            sample_rates: list[float] = []

            for index in range(signal_count):
                label = (labels[index] or f"Channel {index + 1}").strip()
                if "annotation" in label.lower():
                    continue

                sample_rate = float(reader.getSampleFrequency(index))
                if sample_rate <= 0:
                    continue

                signal = sanitize_signal(np.asarray(reader.readSignal(index), dtype=float))
                if signal.size < 2:
                    continue

                channels.append((label, sample_rate, signal))
                sample_rates.append(round(sample_rate, 2))
        finally:
            reader.close()

    if not channels:
        raise HTTPException(status_code=400, detail="No readable EEG channels were found in the EDF/BDF file.")

    target_sample_rate = Counter(sample_rates).most_common(1)[0][0]
    selected_channels = [
        (label, signal)
        for label, sample_rate, signal in channels
        if round(sample_rate, 2) == target_sample_rate
    ]
    if not selected_channels:
        first_label, first_rate, first_signal = channels[0]
        selected_channels = [(first_label, first_signal)]
        target_sample_rate = first_rate

    return build_payload(
        file_name=file_name,
        source_format=Path(file_name).suffix.replace(".", "") or "EDF",
        channel_labels=[label for label, _ in selected_channels],
        channel_arrays=[signal for _, signal in selected_channels],
        sample_rate_hz=float(target_sample_rate),
    )


def parse_upload(file_name: str, raw_bytes: bytes) -> dict:
    suffix = Path(file_name).suffix.lower()
    if suffix in SUPPORTED_BINARY_EXTENSIONS:
        return parse_edf_bdf_upload(file_name, raw_bytes)
    if suffix in SUPPORTED_DELIMITED_EXTENSIONS or not suffix:
        return parse_delimited_upload(file_name, raw_bytes)

    raise HTTPException(
        status_code=415,
        detail="Unsupported file type. Upload EDF, BDF, TSV, or CSV files for analysis.",
    )


@app.get("/api/health")
def healthcheck() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/analyze-upload")
async def analyze_upload(file: UploadFile = File(...)) -> dict:
    raw_bytes = await file.read()
    return parse_upload(file.filename or "upload.tsv", raw_bytes)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
