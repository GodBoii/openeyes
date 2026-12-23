# Models and libraries

Everything here allows free use, also commercial, and redistribution. All of it ships inside the app and the website. Nothing is fetched from anyone else’s server.

| What it does | Model | Source | License |
|---|---|---|---|
| Objects, people, signs, keys (365 kinds) | D-FINE-S, Objects365 | [Peterande/D-FINE](https://github.com/Peterande/D-FINE) | Apache 2.0 |
| Floor, wall, stairs, doors | EfficientViT-Seg-B1, ADE20K | [mit-han-lab/efficientvit](https://github.com/mit-han-lab/efficientvit) | Apache 2.0 |
| Doors, stairs and handles head | trained by us on Open Images | `tools/models/train_doors.py` | MIT (this project) |
| Distance | Depth Anything V2, metric, indoor, **small** | [DepthAnything/Depth-Anything-V2](https://github.com/DepthAnything/Depth-Anything-V2) | Apache 2.0 (only the small model is) |
| Finding text | paddleocr-hebrew word detector | [Rivok on Hugging Face](https://huggingface.co/Rivok), from [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) | Apache 2.0, [NOTICE](../web/licenses/paddleocr-hebrew-NOTICE.txt) |
| Reading Hebrew and English | paddleocr-hebrew SVTRv2 (CTC branch) | same | Apache 2.0, same notice |
| Finding faces | YuNet | [OpenCV Zoo](https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet) | [MIT](../web/licenses/yunet-LICENSE.txt) |
| Smile or not | MobileFaceNet expression model | [OpenCV Zoo](https://github.com/opencv/opencv_zoo/tree/main/models/facial_expression_recognition) | Apache 2.0 |
| Banknotes and coins | trained by us, on MobileNetV4 weights from [timm](https://github.com/huggingface/pytorch-image-models) | `tools/money`, [data sources](../tools/money/SOURCES.md), [measurements](../tools/money/REPORT.md) | MIT (this project), backbone Apache 2.0 |

We changed the published models: fixed input handling, merged post-processing, and stored weights in 8 or 16 bits. The scripts are in `tools/models`. The full Apache text is in [licenses/Apache-2.0.txt](../web/licenses/Apache-2.0.txt).

The author of the Hebrew text models says that the origin of their training data was not fully recorded. We pass that on so that you can judge for yourself.

| Library or asset | Use | License |
|---|---|---|
| [ONNX Runtime](https://github.com/microsoft/onnxruntime) | runs the models, web and Android | [MIT](../web/licenses/onnxruntime-LICENSE.txt) |
| [Rubik](https://github.com/googlefonts/rubik) | the font, full Hebrew | [OFL 1.1](../web/assets/fonts/OFL.txt) |
| [Lucide](https://lucide.dev) | the icons | [ISC](../web/licenses/lucide-LICENSE.txt) |
| Kotlin, Jetpack Compose, CameraX | Android app | Apache 2.0 |
| [quickjs-kt](https://github.com/dokar3/quickjs-kt), QuickJS | runs the shared core on Android | Apache 2.0, MIT |

## Looked at and not used

- **Ultralytics YOLO**: AGPL.
- **SegFormer, larger Depth Anything models**: non-commercial.
- **Face recognition of any kind**: we do not want it.
