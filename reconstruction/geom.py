"""Small mesh-building primitives. All dimensions are in scene units."""
from dataclasses import dataclass
from math import cos, sin, tau

import bpy
from mathutils import Vector


@dataclass(frozen=True)
class Frame:
    x: float = 0
    y: float = 0
    z: float = 0
    side: bool = False

    def __call__(self, u, depth, v):
        if self.side:
            return (self.x - depth, self.y + u, self.z + v)
        return (self.x + u, self.y + depth, self.z + v)


WORLD = Frame()


class Mesh:
    def __init__(self, name):
        self.name = name
        self.vertices = []
        self.faces = []
        self.slots = []
        self.materials = []
        self.smooth = set()

    def add(self, vertices, faces, materials, *, smooth=False):
        first = len(self.vertices)
        self.vertices.extend(vertices)
        if isinstance(materials, str):
            materials = [materials] * len(faces)
        for face, material in zip(faces, materials, strict=True):
            if material not in self.materials:
                self.materials.append(material)
            self.slots.append(self.materials.index(material))
            if smooth:
                self.smooth.add(len(self.faces))
            self.faces.append(tuple(first + i for i in face))

    def loft(self, rings, mat, *, cap=True, end=None, smooth=False):
        count = len(rings[0])
        last = len(rings) - 1
        faces = [(j * count + i, j * count + (i + 1) % count,
                  (j + 1) * count + (i + 1) % count, (j + 1) * count + i)
                 for j in range(last) for i in range(count)]
        materials = [mat] * len(faces)
        if cap:
            faces += [tuple(reversed(range(count))), tuple(last * count + i for i in range(count))]
            materials += [mat, end or mat]
        self.add([p for ring in rings for p in ring], faces, materials, smooth=smooth)

    def prism(self, vertices, direction, mat, *, end=None):
        normal = Vector((0, 0, 0))
        for a, b in zip(vertices, vertices[1:] + vertices[:1]):
            normal += Vector(a).cross(Vector(b))
        if normal.dot(Vector(direction)) < 0:
            vertices = list(reversed(vertices))
        top = [tuple(Vector(p) + Vector(direction)) for p in vertices]
        self.loft([vertices, top], mat, end=end)

    def block(self, x, y, z, w, d, h, mat, *, bevel=.026, frame=WORLD, rng=None):
        b = min(bevel, w * .23, d * .23, h * .30)
        if b==0:
            outline=[(x,y),(x+w,y),(x+w,y+d),(x,y+d)]
            self.loft([[frame(a,b,height) for a,b in outline] for height in (z,z+h)],mat)
            return
        ridge = min(b * 1.65, w * .24, d * .24)
        profile = [(ridge, 0), (w-ridge, 0), (w, ridge), (w, d-ridge),
                   (w-ridge, d), (ridge, d), (0, d-ridge), (0, ridge)]
        irregular = [rng.uniform(-b * .38, b * .38) for _ in profile] if rng else [0.] * 8
        rings = []
        for dz, inset in [(0, b), (b, 0), (h-b, 0), (h, b * .8)]:
            rings.append([frame(x + u + (w/2-u)*inset/(w/2) + noise*sin(i*1.38)*.86,
                                y + v + (d/2-v)*inset/(d/2) + noise*cos(i*1.78)*.71,
                                z + dz + noise)
                          for i, ((u, v), noise) in enumerate(zip(profile, irregular))])
        self.loft(rings, mat)

    def beam(self, a, b, w, d, mat, *, roll=(0, 1, 0), bevel=.025):
        start, stop = Vector(a), Vector(b)
        along = (stop - start).normalized()
        across = Vector(roll).cross(along)
        if across.length < .01:
            across = Vector((1, 0, 0)).cross(along)
        across.normalize()
        depth = along.cross(across)
        c = min(bevel, w*.22, d*.22)
        section = [(-w/2+c,-d/2),(w/2-c,-d/2),(w/2,-d/2+c),(w/2,d/2-c),
                   (w/2-c,d/2),(-w/2+c,d/2),(-w/2,d/2-c),(-w/2,-d/2+c)]
        rings = [[tuple(center + across*u + depth*v) for u, v in section]
                 for center in (start, stop)]
        self.loft(rings, mat)

    def profile(self, center, rings, mat, *, sides=14, axis=(0, 0, 1), stroke=None):
        base, pole = Vector(center), Vector(axis).normalized()
        tangent = pole.cross(Vector((0, 1, 0)))
        if tangent.length < .01:
            tangent = pole.cross(Vector((1, 0, 0)))
        tangent.normalize()
        radial = pole.cross(tangent)
        vertices = [[tuple(base + pole*z + (tangent*cos(i*tau/sides) + radial*sin(i*tau/sides))*r)
                     for i in range(sides)] for z, r in rings]
        self.loft(vertices, mat, end=stroke, smooth=sides >= 10)

    def curve(self, points, radius, mat, *, end_scale=1, sides=6):
        points = list(map(Vector, points))
        rings = []
        for i, p in enumerate(points):
            along = (points[min(i+1, len(points)-1)] - points[max(0, i-1)]).normalized()
            tangent = along.cross(Vector((0, 1, 0)))
            if tangent.length < .1:
                tangent = along.cross(Vector((1, 0, 0)))
            tangent.normalize()
            radial = along.cross(tangent)
            r = radius * (1 - (1 - end_scale) * i / (len(points)-1))
            rings.append([tuple(p + (tangent*cos(k*tau/sides)+radial*sin(k*tau/sides))*r)
                          for k in range(sides)])
        self.loft(rings, mat, smooth=True)

    def finish(self, materials, collection):
        if not self.faces:
            return None
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        for name in self.materials:
            mesh.materials.append(materials[name])
        for i, (face, slot) in enumerate(zip(mesh.polygons, self.slots, strict=True)):
            face.material_index = slot
            face.use_smooth = i in self.smooth
        obj = bpy.data.objects.new(self.name, mesh)
        collection.objects.link(obj)
        return obj
