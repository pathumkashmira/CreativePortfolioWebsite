"""Install as a legacy Blender add-on; exports only deliberately selected data."""
bl_info = {
    'name': 'Pethum Web Toolkit', 'author': 'pethum.dev', 'version': (1, 0, 0),
    'blender': (4, 2, 0), 'location': 'Node Editor > Sidebar > Pethum Web',
    'description': 'Export a node-tree reference JSON and selected scene GLB', 'category': 'Import-Export',
}
import json
import math
from pathlib import Path

SOURCE_LIMIT = 48000


def safe_value(value):
    """Numbers, booleans and short numeric vectors only; omit strings/paths/IDs."""
    if isinstance(value, bool):
        return value
    if isinstance(value, (float, int)):
        return value if math.isfinite(value) else None
    if isinstance(value, (str, bytes)) or value is None:
        return None
    try:
        seq = list(value)
    except (TypeError, ValueError):
        return None
    return seq if 1 <= len(seq) <= 4 and all(isinstance(v, (float, int)) and not isinstance(v, bool) and math.isfinite(v) for v in seq) else None


def socket_data(socket):
    return {'name': str(socket.name)[:80], 'value': safe_value(getattr(socket, 'default_value', None))}


def snapshot(tree, scene, version):
    nodes = list(tree.nodes)
    if not 1 <= len(nodes) <= 100 or len(tree.links) > 240:
        raise ValueError('Choose a tree with 1–100 nodes and at most 240 links.')
    ids = {n.as_pointer(): f'n{i}' for i, n in enumerate(nodes)}
    data = []
    sockets = {}
    for n in nodes:
        if len(n.inputs) > 40 or len(n.outputs) > 40:
            raise ValueError('A node exceeds the 40 socket-per-direction limit.')
        loc = getattr(n, 'location_absolute', n.location)
        ni = ids[n.as_pointer()]
        for direction, collection in [('in', n.inputs), ('out', n.outputs)]:
            for i, socket in enumerate(collection):
                sockets[(ni, direction, socket.as_pointer())] = i
        data.append({'id': ni, 'name': str(n.name)[:120], 'label': str(n.label)[:120],
                     'type': str(n.bl_idname)[:120], 'operation': str(getattr(n, 'operation', ''))[:120],
                     'clamp': bool(getattr(n, 'use_clamp', False)), 'muted': bool(n.mute),
                     'x': float(loc.x), 'y': float(loc.y),
                     'inputs': [socket_data(s) for s in n.inputs], 'outputs': [socket_data(s) for s in n.outputs]})
    links = []
    for l in tree.links:
        a, b = ids[l.from_node.as_pointer()], ids[l.to_node.as_pointer()]
        links.append({'from': a, 'out': sockets[(a, 'out', l.from_socket.as_pointer())],
                      'to': b, 'input': sockets[(b, 'in', l.to_socket.as_pointer())],
                      'inactive': bool(getattr(l, 'is_muted', False)) or not bool(getattr(l, 'is_valid', True))})
    return {'format': 'pethum-blender-source-v1', 'name': str(tree.name)[:120],
            'treeType': str(tree.bl_idname)[:120], 'version': str(version)[:40],
            'animated': tree.animation_data is not None, 'fps': scene.render.fps / scene.render.fps_base,
            'start': scene.frame_start, 'end': scene.frame_end, 'nodes': data, 'links': links}


def encode_snapshot(data):
    raw = json.dumps(data, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode('utf-8')
    if len(raw) > SOURCE_LIMIT:
        raise ValueError('JSON exceeds 48 KB; export a smaller node tree.')
    return raw


# Pure snapshot functions above are testable outside Blender.
try:
    import bpy
    from bpy_extras.io_utils import ExportHelper
except ImportError:
    bpy = None

if bpy is not None:
    class PETHUM_OT_export_nodes(bpy.types.Operator, ExportHelper):
        bl_idname = 'pethum.export_web_nodes'
        bl_label = 'Export node reference JSON'
        filename_ext = '.json'
        filter_glob: bpy.props.StringProperty(default='*.json', options={'HIDDEN'})

        @classmethod
        def poll(cls, context):
            return context.space_data is not None and getattr(context.space_data, 'edit_tree', None) is not None

        def invoke(self, context, event):
            # Capture the active tree before the file browser changes context.
            try:
                self._payload = encode_snapshot(snapshot(context.space_data.edit_tree, context.scene, bpy.app.version_string))
            except Exception as exc:
                self.report({'ERROR'}, str(exc))
                return {'CANCELLED'}
            self.filepath = bpy.path.abspath('//blender-node-reference.json')
            return ExportHelper.invoke(self, context, event)

        def execute(self, context):
            try:
                payload = getattr(self, '_payload', None)
                if payload is None:
                    payload = encode_snapshot(snapshot(context.space_data.edit_tree, context.scene, bpy.app.version_string))
                Path(bpy.path.ensure_ext(self.filepath, '.json')).write_bytes(payload)
            except Exception as exc:
                self.report({'ERROR'}, str(exc))
                return {'CANCELLED'}
            self.report({'INFO'}, 'Node reference exported. Review before publishing.')
            return {'FINISHED'}

    class PETHUM_OT_export_scene(bpy.types.Operator, ExportHelper):
        bl_idname = 'pethum.export_web_scene'
        bl_label = 'Export selected scene GLB'
        filename_ext = '.glb'
        filter_glob: bpy.props.StringProperty(default='*.glb', options={'HIDDEN'})

        @classmethod
        def poll(cls, context):
            return bool(context.selected_objects)

        def invoke(self, context, event):
            self.filepath = bpy.path.abspath('//web-scene.glb')
            return ExportHelper.invoke(self, context, event)

        def execute(self, context):
            if not context.selected_objects:
                self.report({'ERROR'}, 'Select the required objects, camera and lights first.')
                return {'CANCELLED'}
            try:
                result = bpy.ops.export_scene.gltf(filepath=bpy.path.ensure_ext(self.filepath, '.glb'), export_format='GLB',
                    use_selection=True, export_cameras=True, export_lights=True, export_animations=True, export_yup=True)
                if 'FINISHED' not in result:
                    raise RuntimeError('glTF exporter did not finish')
            except Exception as exc:
                self.report({'ERROR'}, str(exc))
                return {'CANCELLED'}
            self.report({'INFO'}, 'Selected scene exported. Review supported materials and animations.')
            return {'FINISHED'}

    class PETHUM_PT_web(bpy.types.Panel):
        bl_label = 'Blender to Web'
        bl_idname = 'PETHUM_PT_web'
        bl_space_type = 'NODE_EDITOR'
        bl_region_type = 'UI'
        bl_category = 'Pethum Web'

        def draw(self, context):
            self.layout.operator('pethum.export_web_nodes')
            self.layout.operator('pethum.export_web_scene')
            self.layout.label(text='Tag scalar nodes: web:amplitude')
            self.layout.label(text='Review JSON before publishing')

    CLASSES = (PETHUM_OT_export_nodes, PETHUM_OT_export_scene, PETHUM_PT_web)

    def register():
        for cls in CLASSES:
            bpy.utils.register_class(cls)

    def unregister():
        for cls in reversed(CLASSES):
            bpy.utils.unregister_class(cls)

    if __name__ == '__main__':
        register()
