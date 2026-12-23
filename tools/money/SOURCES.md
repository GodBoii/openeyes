# Money recognition: data sources and licences

What ships in this repository: the trained weights (`web/models/money.onnx`), the scripts here, and the
photos in `testdata/images/money-*.jpg`. Reference images that are not openly licensed are **not** committed.

## Used for training
| Source | What | Licence / status | In repo? |
|---|---|---|---|
| Bank of Israel website, *Banknotes and coins* | 8 scans, current notes 20/50/100/200, both sides | Copyright Bank of Israel. No open licence. Used only as a visual reference to teach the model what a note looks like | No |
| Wikimedia Commons, Bank of Israel coin images | 1, 5 and 2, 10, 1/2 NIS and 10 agorot, current designs | Commons tag "Use permitted by the BOI, Currency Department" (not a CC licence) | No |
| Wikimedia Commons, user coin photos (`One_NIS_SE_HANUKKA`, `Half_NIS_SE_HANUKKA`, `10_agurot_hannukah`, `Five_NIS_SE_Levi_Eshkol`) | single coins | Public domain (photo) | No |
| Wikimedia Commons `1_new_shekel.jpg` (Kalashnov) | single coin pair | CC BY-SA 3.0 | No |
| uscurrency.gov (U.S. Currency Education Program) | 14 specimen scans, $1 to $100, both sides | U.S. government work, public domain | No |
| Roboflow-100 `currency-v4f8j`, train split (via Hugging Face `Francesco/currency-v4f8j`) | 576 real photos of US notes and coins with boxes | CC BY 4.0 | Test photos only |
| Open Images V7 validation | about 2,100 photos as backgrounds and negatives | Images CC BY 2.0, annotations CC BY 4.0 | No |
| Commons scans of the withdrawn series B notes, 5 lira, 10 NIS note; `Israeli_Coins.jpg` | look-alike negatives | PD and "Use permitted by the BOI" | No |
| Hugging Face `RichMiguel/Banknotes-Coins` | Philippine notes as negatives | MIT | No |
| Backbone `timm/mobilenetv4_conv_small.e2400_r224_in1k` | ImageNet-1k pretrained weights | Apache-2.0 | Inside the model |

## Held out, used only for evaluation
| Source | Licence |
|---|---|
| Roboflow-100 `currency-v4f8j` valid + test splits | CC BY 4.0 |
| `Reuven Rivlin receives the new bills for NIS, November 2017 (1098).jpg` (Mark Neyman / Government Press Office of Israel), Commons, cropped to the framed notes | CC BY-SA 3.0 |
| `PikiWiki Israel 49987 / 49989 / 50000 israeli coins.jpg` (חן חייק) | CC BY 2.5 |
| `Scattered coins - Israeli currency New Israeli Shekel.JPG` (Revital Salomon), `Israeli 2 New-Shekel coins.jpg` (Ortmozkin2) | CC BY-SA 4.0 |
| `Ten Agorot Israeli Coins`, `10 coin shekel.jpg`, `5 coin shekel.jpg` | CC0 |
| `10-shekel coin standing on edge.jpg` (Soap) | Public domain |
| Commons specimen images of the current notes (other serial numbers than the training scans) | "Use permitted by the BOI" (not committed) |

## Looked at and not used
Roboflow Universe shekel projects (site refused automated access, not bypassed); Openverse (daily quota);
`Ayodelesamuel1/UsCoinsCommon` (origin of the photos unclear); BankNote-Net (no shekel; its public encoder
gives one label per picture, while we need several notes and coins with positions).
