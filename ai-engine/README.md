# AI Engine

Place your trained YOLOv8 model file here:

```
ai-engine/
└── best.pt   ← your custom trained model
```

The backend reads this file via the `MODEL_PATH` environment variable (default: `./ai-engine/best.pt`).
