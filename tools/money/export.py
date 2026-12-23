"""usage: export.py detector.pt reader.pt out.onnx -> opset 17, weights stored as fp16 + Cast (runs as fp32)."""
import sys,torch,onnx,numpy as np
from onnx import helper,numpy_helper,TensorProto as T
from model import Money,Reader,Export
d=Money(False); d.load_state_dict(torch.load(sys.argv[1])); r=Reader(False); r.load_state_dict(torch.load(sys.argv[2])); m=Export(d,r).eval(); O=sys.argv[3]
torch.onnx.export(m,torch.rand(1,3,640,640)*255,O,opset_version=17,input_names=['input'],output_names=['dets','probs'],dynamo=False)
g=onnx.load(O); N=[]
for i in g.graph.initializer:
    a=numpy_helper.to_array(i)
    if a.dtype==np.float32 and a.size>64: n=i.name; i.CopyFrom(numpy_helper.from_array(a.astype('f2'),n+'_f16')); N.append(helper.make_node('Cast',[n+'_f16'],[n],to=T.FLOAT))
for k in reversed(N): g.graph.node.insert(0,k)
onnx.checker.check_model(g); onnx.save(g,O)
