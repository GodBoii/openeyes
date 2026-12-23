#!/bin/bash
# usage: score.sh root detector reader out   (detector.pt + reader.pt -> out.onnx -> evaluation text)
cd "$1"; T="$(dirname "$(readlink -f "$0")")"; export OMP_NUM_THREADS=1 PYTHONPATH="$T"; P=${PYTHON:-/opt/ml/bin/python}
$P "$T/export.py" $2.pt $3.pt $4.onnx 2>&1 | grep -E "Error" ; $P "$T/dump.py" . $4.onnx d$4 && node "$T/evaluate.mjs" d$4/dump.json
