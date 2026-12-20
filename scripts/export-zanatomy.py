import bpy, sys, json, struct, base64
bpy.ops.wm.open_mainfile(filepath=sys.argv[1], use_scripts=False)
want = sys.argv[3:]
dg = bpy.context.evaluated_depsgraph_get()
res = {}
for name in want:
    o = bpy.data.objects.get(name)
    if o is None or o.type != 'MESH': print("MISSING", name); continue
    ev = o.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles()
    M = o.matrix_world
    pos = []
    for v in me.vertices:
        w = M @ v.co; pos += [w.x, w.z, -w.y]
    idx = []
    for t in me.loop_triangles: idx += list(t.vertices)
    res[name] = {"v": len(pos)//3, "i": len(idx), "pos": [round(x, 6) for x in pos], "idx": idx}
    mn = [min(pos[a::3]) for a in range(3)]; mx = [max(pos[a::3]) for a in range(3)]
    print(name, len(pos)//3, len(idx)//3, [round(x,4) for x in mn], [round(x,4) for x in mx], "mods", [m.type for m in o.modifiers])
    ev.to_mesh_clear()
json.dump(res, open(sys.argv[2], 'w'))
