import importlib.util
import json
import unittest
from pathlib import Path
from types import SimpleNamespace as S

spec = importlib.util.spec_from_file_location('toolkit', Path(__file__).resolve().parents[1] / 'blender' / 'pethum_web_toolkit.py')
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

class Ptr(S):
    def as_pointer(self):
        return id(self)

class ExportTests(unittest.TestCase):
    def test_numeric_and_private_values(self):
        self.assertEqual(mod.safe_value([1, 2, 3]), [1, 2, 3])
        self.assertIsNone(mod.safe_value('/private/path.blend'))
        self.assertIsNone(mod.safe_value(float('nan')))
        self.assertIsNone(mod.safe_value([1, float('inf')]))

    def test_snapshot_links_and_positions(self):
        a = Ptr(name='Value', label='web:amplitude', bl_idname='ShaderNodeValue', mute=False, location=S(x=100,y=20), inputs=[], outputs=[Ptr(name='Value', default_value=12)])
        b = Ptr(name='Math', label='', bl_idname='ShaderNodeMath', operation='ADD', mute=False, location=S(x=350,y=-30), inputs=[Ptr(name='Value', default_value=0), Ptr(name='Value', default_value=3)], outputs=[Ptr(name='Value', default_value=0)])
        tree = S(name='Study', bl_idname='GeometryNodeTree', nodes=[a,b], links=[S(from_node=a,to_node=b,from_socket=a.outputs[0],to_socket=b.inputs[0])], animation_data=None)
        scene = S(render=S(fps=24,fps_base=1), frame_start=1,frame_end=120)
        payload=json.loads(mod.encode_snapshot(mod.snapshot(tree,scene,'4.5')))
        self.assertEqual(payload['links'], [{'from':'n0','out':0,'to':'n1','input':0,'inactive':False}])
        self.assertEqual(payload['nodes'][0]['outputs'][0]['value'],12)
        self.assertEqual(payload['nodes'][1]['x'],350)
        self.assertEqual(payload['fps'],24)

    def test_size_limit(self):
        with self.assertRaises(ValueError):
            mod.encode_snapshot({'name':'x'*48001})

if __name__ == '__main__':
    unittest.main()
