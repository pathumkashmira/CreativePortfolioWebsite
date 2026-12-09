"""Run inside Blender Text Editor after selecting the objects to publish.
Writes a line-only GLB of polygon edges BEFORE glTF triangulation. No scene edits.
Set EVALUATED=False for the base mesh cage, True for the current evaluated pose.
"""
import bpy
import json
import math
import struct
from array import array
from pathlib import Path
import sys

EVALUATED = True
OUTPUT = bpy.path.abspath('//authored-topology.glb')
MAX_EDGES = 500_000


def write_lines(path, points):
    if not points or len(points) % 6:
        raise ValueError('Expected nonempty XYZ segment endpoints')
    if not all(math.isfinite(v) for v in points):
        raise ValueError('Non-finite edge positions')
    if len(points) // 6 > MAX_EDGES:
        raise ValueError('Too many edges; select fewer objects')
    values = array('f', points)
    if sys.byteorder != 'little':
        values.byteswap()
    payload = values.tobytes()
    gltf = {'asset': {'version': '2.0', 'generator': 'pethum.dev authored topology'},
            'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
            'meshes': [{'primitives': [{'attributes': {'POSITION': 0}, 'mode': 1}]}],
            'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(points)//3, 'type': 'VEC3',
                           'min': [min(points[k::3]) for k in range(3)], 'max': [max(points[k::3]) for k in range(3)]}],
            'bufferViews': [{'buffer': 0, 'byteOffset': 0, 'byteLength': len(payload), 'target': 34962}],
            'buffers': [{'byteLength': len(payload)}]}
    meta = json.dumps(gltf, separators=(',', ':')).encode('utf8')
    meta += b' ' * (-len(meta) % 4)
    Path(path).write_bytes(struct.pack('<4sII', b'glTF', 2, 12+8+len(meta)+8+len(payload)) +
                           struct.pack('<I4s', len(meta), b'JSON') + meta +
                           struct.pack('<I4s', len(payload), b'BIN\0') + payload)


def main():
    deps = bpy.context.evaluated_depsgraph_get()
    points = array('f')
    for obj in bpy.context.selected_objects:
        if obj.type != 'MESH':
            continue
        source = obj.evaluated_get(deps) if EVALUATED else obj
        mesh = source.to_mesh() if EVALUATED else obj.data
        try:
            if len(points)//6 + len(mesh.edges) > MAX_EDGES:
                raise ValueError('Too many edges; select fewer objects')
            for edge in mesh.edges:
                for index in edge.vertices:
                    p = source.matrix_world @ mesh.vertices[index].co
                    points.extend((p.x, p.z, -p.y))  # Blender Z-up to glTF Y-up
        finally:
            if EVALUATED:
                source.to_mesh_clear()
    write_lines(OUTPUT, points)
    print('Authored topology:', OUTPUT, len(points)//6, 'edges')

if __name__ == '__main__':
    main()
