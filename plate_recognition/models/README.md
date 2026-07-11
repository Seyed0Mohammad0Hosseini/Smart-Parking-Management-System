# Model weights

The project includes its trained YOLOv8n plate detector at the default path:

```text
models/plate_model.pt
```

The detector was trained from the [Iranian License Plates v4 dataset](https://universe.roboflow.com/ml-datasets/iranian-license-plates/dataset/4)
published through Roboflow under CC BY 4.0. Its reported metrics measure plate
localization only; EasyOCR is responsible for reading the plate characters.
