from __future__ import annotations

import argparse
import json
from pathlib import Path

from parking_congestion.data import DEFAULT_DATASET_PATH, DEFAULT_MODEL_PATH, download_dataset, ensure_dataset
from parking_congestion.predictor import list_known_parkings, predict_congestion
from parking_congestion.trainer import train_model


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="parking-congestion")
    subparsers = parser.add_subparsers(dest="command", required=True)

    download_parser = subparsers.add_parser("download")
    download_parser.add_argument("--output", default=str(DEFAULT_DATASET_PATH))
    download_parser.add_argument("--force", action="store_true")

    train_parser = subparsers.add_parser("train")
    train_parser.add_argument("--data", default=str(DEFAULT_DATASET_PATH))
    train_parser.add_argument("--model", default=str(DEFAULT_MODEL_PATH))
    train_parser.add_argument("--test-size", type=float, default=0.2)
    train_parser.add_argument("--random-state", type=int, default=42)
    train_parser.add_argument("--download", action="store_true")

    predict_parser = subparsers.add_parser("predict")
    predict_parser.add_argument("--model", default=str(DEFAULT_MODEL_PATH))
    predict_parser.add_argument("--parking-id", required=True)
    predict_parser.add_argument("--datetime", required=True)
    predict_parser.add_argument("--capacity", type=int)
    predict_parser.add_argument("--hours", type=int, default=1)
    predict_parser.add_argument("--interval-minutes", type=int, default=60)
    predict_parser.add_argument("--json", action="store_true")

    parkings_parser = subparsers.add_parser("parkings")
    parkings_parser.add_argument("--model", default=str(DEFAULT_MODEL_PATH))
    parkings_parser.add_argument("--json", action="store_true")

    return parser


def print_table(rows: list[dict[str, object]]) -> None:
    if not rows:
        print("No rows")
        return
    columns = list(rows[0].keys())
    widths = {column: max(len(str(column)), *(len(str(row.get(column, ""))) for row in rows)) for column in columns}
    header = "  ".join(str(column).ljust(widths[column]) for column in columns)
    separator = "  ".join("-" * widths[column] for column in columns)
    print(header)
    print(separator)
    for row in rows:
        print("  ".join(str(row.get(column, "")).ljust(widths[column]) for column in columns))


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()

    if args.command == "download":
        path = download_dataset(args.output, force=args.force)
        print(json.dumps({"dataset_path": str(Path(path).resolve())}, indent=2))
        return 0

    if args.command == "train":
        data_path = ensure_dataset(args.data) if args.download else Path(args.data)
        result = train_model(
            data_path=data_path,
            model_path=args.model,
            test_size=args.test_size,
            random_state=args.random_state,
        )
        print(json.dumps(result, indent=2))
        return 0

    if args.command == "predict":
        rows = predict_congestion(
            parking_id=args.parking_id,
            when=args.datetime,
            capacity=args.capacity,
            hours=args.hours,
            interval_minutes=args.interval_minutes,
            model_path=args.model,
        )
        if args.json:
            print(json.dumps(rows, indent=2))
        else:
            print_table(rows)
        return 0

    if args.command == "parkings":
        rows = list_known_parkings(args.model)
        if args.json:
            print(json.dumps(rows, indent=2))
        else:
            print_table(rows)
        return 0

    parser.print_help()
    return 1
