"""Export the scene models used by both apps.

Every exported model takes RGB float32 NCHW in 0..255; normalisation is baked
into the graph, so web and Android share one trivial preprocessing step.

  python tools/models/export_scene.py SRC_DIR EFFICIENTVIT_REPO OUT_DIR

SRC_DIR: effvit_b1.pt, doors.pt (from train_doors.py), dfine_s.onnx, depth.onnx, yunet.onnx, fer.onnx,
         heb_word-det_det.onnx, heb_*ctc.onnx   (see docs/MODELS.md for URLs)
"""
import sys, os, torch, onnx, numpy as np
from onnx import helper as h, numpy_helper as nh, TensorProto as T

src, evrepo, out = sys.argv[1:4]
sys.path.insert(0, evrepo)
os.makedirs(out, exist_ok=True)
IM, IS = [123.675, 116.28, 103.53], [58.395, 57.12, 57.375]


def shrink(m, w8=False):
    """Store float32 weights as float16 plus a Cast (or int8 plus Cast and a
    per-channel scale when w8). ORT folds these at load time, so inference stays
    float32: a half or a quarter of the download, same speed."""
    ini, casts = [], []
    axis = {}
    for n in m.graph.node:
        if n.op_type == 'Conv': axis[n.input[1]] = 0
        if n.op_type == 'MatMul': axis[n.input[1]] = -1
    for t in m.graph.initializer:
        a = nh.to_array(t)
        if w8 and a.dtype == np.float32 and a.ndim >= 2 and a.size > 4096 and t.name in axis:
            ax = axis[t.name] % a.ndim
            sc = np.abs(a).max(axis=tuple(i for i in range(a.ndim) if i != ax), keepdims=True) / 127
            sc[sc == 0] = 1
            ini += [nh.from_array(np.round(a / sc).astype(np.int8), t.name + '_i8'), nh.from_array(sc.astype(np.float32), t.name + '_sc')]
            casts += [h.make_node('Cast', [t.name + '_i8'], [t.name + '_i8f'], to=T.FLOAT),
                      h.make_node('Mul', [t.name + '_i8f', t.name + '_sc'], [t.name])]
        elif a.dtype == np.float32 and a.size > 256:
            ini.append(nh.from_array(np.clip(a, -65504, 65504).astype(np.float16), t.name + '_f16'))
            casts.append(h.make_node('Cast', [t.name + '_f16'], [t.name], to=T.FLOAT))
        else:
            ini.append(t)
    names = {t.name for t in m.graph.initializer}
    keep = [i for i in m.graph.input if i.name not in names]
    del m.graph.input[:]; m.graph.input.extend(keep)
    del m.graph.initializer[:]; m.graph.initializer.extend(ini)
    for c in reversed(casts):
        m.graph.node.insert(0, c)
    return m


def bake(m, mean, std, bgr=False, gray=False):
    g = m.graph; inp = [i for i in g.input][0]; old = inp.name
    g.initializer.extend([nh.from_array(np.float32(mean).reshape(1, 3, 1, 1), 'oe_mean'),
                          nh.from_array(np.float32(std).reshape(1, 3, 1, 1), 'oe_std')])
    for n in g.node:
        for k, x in enumerate(n.input):
            if x == old: n.input[k] = 'oe_norm'
    inp.name = 'input'; first = 'input'; nodes = []
    if bgr:
        g.initializer.append(nh.from_array(np.int64([2, 1, 0]), 'oe_bgr'))
        nodes.append(h.make_node('Gather', ['input', 'oe_bgr'], ['oe_swapped'], axis=1)); first = 'oe_swapped'
    nodes += [h.make_node('Sub', [first, 'oe_mean'], ['oe_c']), h.make_node('Div', ['oe_c', 'oe_std'], ['oe_norm'])]
    for n in reversed(nodes): g.node.insert(0, n)
    return m


def fix(m, shape):
    d = [i for i in m.graph.input if i.name == 'input'][0].type.tensor_type.shape.dim
    for k, v in enumerate(shape):
        if v: d[k].dim_value = v
    return m


def tail(m, nodes, outs, consts={}):
    """Append post-processing so both hosts receive small, ready arrays."""
    for k, v in consts.items(): m.graph.initializer.append(nh.from_array(np.asarray(v), k))
    m.graph.node.extend(nodes); del m.graph.output[:]
    m.graph.output.extend([h.make_tensor_value_info(n, t, [f'{n}_{i}' for i in range(r)]) for n, t, r in outs])
    return m


def save(m, name, w8=False):
    m = shrink(m, w8)
    onnx.checker.check_model(m)
    p = os.path.join(out, name); onnx.save(m, p); print(name, os.path.getsize(p) // 1024, 'KB')


def seg():
    from unittest.mock import MagicMock
    for k in ('onnxsim', 'torchpack', 'wandb', 'segment_anything'):  # trainer-only imports
        try: __import__(k)
        except Exception: sys.modules[k] = MagicMock()
    sys.modules['efficientvit.models.nn.triton_rms_norm'] = MagicMock()  # GPU-only norm, unused by B1
    sys.modules['efficientvit.models.efficientvit.sam'] = MagicMock(__all__=[])
    from efficientvit.seg_model_zoo import create_efficientvit_seg_model
    net = create_efficientvit_seg_model('efficientvit-seg-b1-ade20k', pretrained=False)
    sd = torch.load(f'{src}/effvit_b1.pt', map_location='cpu', weights_only=True)
    net.load_state_dict(sd.get('state_dict', sd)); net.eval()

    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from doors_head import Head
    doors = Head(); doors.load_state_dict(torch.load(f'{src}/doors.pt', map_location='cpu', weights_only=True)); doors.eval()

    class W(torch.nn.Module):
        def __init__(s): super().__init__(); s.n = net; s.d = doors
        def forward(s, x):
            x = (x - torch.tensor(IM).view(1, 3, 1, 1)) / torch.tensor(IS).view(1, 3, 1, 1)
            f = s.n.backbone(x); p = s.n.head(dict(f))['segout'].softmax(1); c, l = p.max(1)
            q, box = s.d(f['stage2'], f['stage3'], f['stage4']); q = q.sigmoid()
            top = torch.nn.functional.max_pool2d(q, 3, 1, 1)  # keep only the peaks
            return l.to(torch.int32), c, (q * (q >= top).float())[0], box[0]
    f = f'{out}/_seg.onnx'
    torch.onnx.export(W(), torch.zeros(1, 3, 448, 448), f, opset_version=17, input_names=['input'],
                      output_names=['label', 'conf', 'heat', 'ltrb'], dynamo=False)
    save(onnx.load(f), 'seg.onnx'); os.remove(f)


if __name__ == '__main__':
    if '--no-seg' not in sys.argv: seg()
    N = h.make_node
    m = fix(bake(onnx.load(f'{src}/dfine_s.onnx'), [0] * 3, [255] * 3), [1, 3, 0, 0])
    save(tail(m, [N('Sigmoid', ['logits'], ['oe_p']), N('ReduceMax', ['oe_p'], ['score'], axes=[2], keepdims=0),
                  N('ArgMax', ['oe_p'], ['oe_l'], axis=2, keepdims=0), N('Cast', ['oe_l'], ['label'], to=T.INT32),
                  N('Identity', ['pred_boxes'], ['box'])],
              [('score', T.FLOAT, 2), ('label', T.INT32, 2), ('box', T.FLOAT, 3)]), 'objects.onnx', w8=True)
    m = fix(bake(onnx.load(f'{src}/depth.onnx'), IM, IS), [1, 3, 0, 0])
    save(tail(m, [N('Unsqueeze', ['predicted_depth', 'oe_ax'], ['oe_d']),
                  N('AveragePool', ['oe_d'], ['depth'], kernel_shape=[4, 4], strides=[4, 4])],
              [('depth', T.FLOAT, 4)], {'oe_ax': np.int64([1])}), 'depth.onnx', w8=True)
    m = onnx.load(f'{src}/yunet.onnx'); save(bake(m, [0] * 3, [1] * 3, bgr=True), 'faces.onnx')
    m = onnx.load(f'{src}/fer.onnx'); save(bake(m, [127.5] * 3, [127.5] * 3), 'expression.onnx')
    m = bake(onnx.load(f'{src}/heb_word-det_det.onnx'), IM, IS); o = m.graph.output[0].name
    save(tail(m, [N('MaxPool', [o], ['oe_h'], kernel_shape=[2, 2], strides=[2, 2]), N('Mul', ['oe_h', 'oe_255'], ['oe_m']),
                  N('Cast', ['oe_m'], ['map'], to=T.UINT8)], [('map', T.UINT8, 4)], {'oe_255': np.float32(255)}), 'text_det.onnx')
    m = bake(onnx.load(f'{src}/heb_server-svtrv2_ctc.onnx'), [127.5] * 3, [127.5] * 3, bgr=True); o = m.graph.output[0].name
    save(tail(m, [N('ArgMax', [o], ['oe_l'], axis=2, keepdims=0), N('Cast', ['oe_l'], ['index'], to=T.INT32),
                  N('ReduceMax', [o], ['prob'], axes=[2], keepdims=0)], [('index', T.INT32, 2), ('prob', T.FLOAT, 2)]), 'text_rec.onnx', w8=True)
