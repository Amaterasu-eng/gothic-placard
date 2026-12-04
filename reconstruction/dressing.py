"""Dimensional cloth, market props, forged lamps, and surface-following ivy."""
from math import atan2, cos, pi, sin, tau
from random import Random

import bpy
from mathutils import Vector

from geom import Frame, Mesh
from layout import ENTRY, LEFT


def cloth(mesh,frame,u,z,w,depth,drop,rng,panels=7):
    strips=panels*6
    runs=12
    folds=[rng.uniform(.043,.079) for _ in range(panels)]

    def position(i,j,under=0):
        v=i/strips
        t=j/runs
        panel=min(i//6,panels-1)
        local=(i%6)/6
        seam=sin(pi*local)
        x=u+w*v+.018*sin(v*15)*sin(t*pi)
        dy=-depth*t-.031*seam*t**4
        height=z-drop*t-.26*sin(pi*t)**1.2+folds[panel]*seam*sin(t*pi/2)*1.5
        if j==runs:
            height-=.065*seam
        return frame(x,dy,height-under)

    top=[position(i,j) for j in range(runs+1) for i in range(strips+1)]
    bottom=[position(i,j,.022) for j in range(runs+1) for i in range(strips+1)]
    stride=strips+1
    n=len(top)
    faces=[]
    mats=[]
    for j in range(runs):
        for i in range(strips):
            a=j*stride+i
            faces += [(a,a+stride,a+stride+1,a+1),(a+n,a+n+1,a+stride+1+n,a+stride+n)]
            mats += [f"cloth{(i//6)%4}",f"cloth{(i//6+1)%4}"]
    boundary=list(range(stride))+[j*stride+strips for j in range(1,runs+1)]
    boundary += [runs*stride+i for i in range(strips-1,-1,-1)]
    boundary += [j*stride for j in range(runs-1,0,-1)]
    for a,b in zip(boundary,boundary[1:]+boundary[:1]):
        faces.append((a,b,b+n,a+n))
        mats.append("cord")
    mesh.add(top+bottom,faces,mats,smooth=True)
    for i in range(0,strips+1,6):
        mesh.curve([position(i,j,-.013) for j in range(runs+1)],.009,"cord",sides=5)
    for j in range(panels):
        points=[]
        for i in range(7):
            p=Vector(position(6*j+i,runs))
            p.z-=.067*sin(pi*i/6)
            points.append(tuple(p))
        ribbon=[*points,*[position(6*j+i,runs) for i in reversed(range(7))]]
        into=Vector(frame(0,.022,0))-Vector(frame(0,0,0))
        mesh.prism(ribbon,into,f"cloth{j%4}")
    mesh.beam(frame(u-.10,.018,z),frame(u+w+.095,.018,z),.075,.083,"beam0",bevel=.012)
    mesh.beam(frame(u-.07,-depth,z-drop-.057),frame(u+w+.072,-depth,z-drop-.056),.067,.073,"beam2")
    for x in [u+.12,u+w-.15]:
        mesh.beam(frame(x,-depth+.04,z-drop-.09),frame(x,.021,z-drop-.84),.108,.118,"beam0")
        segment=[frame(x,.027,z-drop-.63),frame(x,-depth*.30,z-drop-.51),
                 frame(x,-depth*.70,z-drop-.34),frame(x,-depth+.06,z-drop-.11)]
        mesh.curve(segment,.043,"beam2",sides=6)


def barrel(mesh,x,y,z,r,h,rng,fruit=False):
    rings=[(0,r*.78),(.049,r*.88),(h*.21,r*.99),(h*.52,r),
           (h*.81,r*.97),(h-.035,r*.82),(h,r*.80)]
    sides=14
    for i in range(sides):
        a,b=tau*i/sides+.004,tau*(i+1)/sides-.004
        panels=[]
        for height,wide in rings:
            panels.append([(x+k*cos(t),y+k*sin(t),z+height) for k,t in
                           ((wide,a),(wide,b),(wide-.052,b),(wide-.052,a))])
        mesh.loft(panels,f"plank{rng.randrange(5)}")
    mesh.profile((x,y,z+h-.042),[(0,r*.79),(.033,r*.79)],"recess" if fruit else "plank0",sides=18)
    for t in [.12,.37,.79,.92]:
        s=max(r*.81,r*(.99-.89*(t-.5)**2))
        mesh.profile((x,y,z+h*t),[(0,s-.011),(.009,s+.012),(.073,s+.012),(.086,s-.011)],
                     "iron",sides=20)
        profile=[(0,.013),(.018,.014)]
        for i in range(4):
            a=tau*i/4
            mesh.profile((x+s*cos(a),y+s*sin(a),z+h*t+.042),profile,"bronze",sides=6,
                         axis=(cos(a),sin(a),0))
    if fruit:
        for i in range(13):
            a=i*2.39
            rr=r*.65*(i/13)**.5
            v=mesh_location(x,y,z+h-.02,rr,a)
            ph=rng.uniform(.081,.116)
            mesh.profile(v,[(0,ph*.44),(ph*.34,ph*.84),(ph*.76,ph*.76),(ph,ph*.24)],
                         "fruit",sides=10)


def mesh_location(x,y,z,r,a):
    return (x+r*cos(a),y+r*sin(a),z)


def crate(mesh,x,y,z,w,d,h,rng,open_top=False):
    for i in range(5):
        a=i*w/5
        mesh.block(x+a,y,z,w/5-.009,.073,h,f"plank{rng.randrange(5)}",bevel=.011)
        mesh.block(x+a,y+d-.073,z,w/5-.009,.073,h,f"plank{rng.randrange(5)}",bevel=.011)
    for i in range(4):
        b=i*d/4
        mesh.block(x,y+b,z,.074,d/4-.008,h,"plank1",bevel=.009)
        mesh.block(x+w-.075,y+b,z,.073,d/4-.008,h,"plank2",bevel=.009)
    for level in [z+.043,z+h-.045]:
        mesh.beam((x-.017,y-.014,level),(x+w+.014,y-.014,level),.076,.065,"beam2")
        mesh.beam((x+w+.008,y,level),(x+w+.008,y+d,level),.076,.062,"beam2")
    for a,b in [(x+.046,x+w-.051),(x+w-.048,x+.048)]:
        mesh.beam((a,y-.026,z+.052),(b,y-.026,z+h-.052),.062,.07,"beam0",bevel=.013)
    mesh.beam((x+w+.027,y+.061,z+.053),(x+w+.027,y+d-.042,z+h-.049),.061,.066,"beam1",roll=(1,0,0))
    if not open_top:
        for i in range(4):
            a=i*w/4
            mesh.block(x+a+.01,y+.012,z+h-.014,w/4-.014,d-.022,.04,"plank0",bevel=.008)


def bottle(mesh,x,y,z,h,r,mat):
    mesh.profile((x,y,z),[(0,r*.84),(.034,r),(h*.54,r*.91),(h*.70,r*.74),(h*.77,r*.42),
                         (h*.94,r*.38),(h*.966,r*.51),(h,r*.50)],mat,sides=13)
    mesh.profile((x,y,z+h-.002),[(0,r*.38),(.023,r*.35)],"bronze",sides=8)
    mesh.block(x-r*.43,y-r*.94,z+h*.26,r*.86,.019,h*.25,"paper",bevel=.005)


def stall(mesh,x,y,z,w,d,h,rng,stock=True):
    count=round(w/.14)
    for i in range(count):
        u=x+i*w/count
        mesh.block(u,y,z,w/count-.009,.083,h,f"plank{rng.randrange(5)}",bevel=.015)
    for a in [x+.04,x+w-.04]:
        mesh.beam((a,y+.018,z),(a,y+.018,z+h),.095,.13,"beam0")
    mesh.block(x-.06,y-.05,z+h,w+.12,d+.12,.091,"plank2",bevel=.022)
    mesh.beam((x,y-.025,z+.09),(x+w,y-.025,z+.09),.074,.095,"beam1")
    if stock:
        for i in range(6):
            pos=x+.12+i*min(.22,w*.104)
            if pos<x+w-.06:
                bottle(mesh,pos,y+d*.48+rng.uniform(-.041,.048),z+h+.093,
                       rng.uniform(.22,.40),rng.uniform(.052,.085),
                       rng.choice(["ceramic","slate blue","paver2","warm glass"]))
    for col in range(2):
        a=x+w-(col+1)*.23
        for layer in range(4-col):
            dz=z+h+.097+layer*.061
            mesh.block(a+rng.uniform(-.022,.025),y+d*.31,dz,.22,.21,.048,"paper",bevel=.007)
            mesh.block(a-.012,y+d*.31-.011,dz-.023,.24,.229,.018,"book",bevel=.006)


def bottle_shelf(mesh,x,y,z,w,rng):
    for i in range(2):
        level=z+i*.40
        mesh.block(x,y,level,w,.21,.062,"plank2",bevel=.013)
        for t in [.08,w-.08]:
            mesh.beam((x+t,y+.13,level-.045),(x+t,y+.175,level-.19),.04,.046,"beam1")
        for j in range(max(2,round(w/.138))):
            a=x+.071+j*.139
            bottle(mesh,a,y+.086,level+.065,rng.uniform(.17,.24),rng.uniform(.035,.045),
                   rng.choice(["paver2","slate blue","ceramic"]))


def counter_runner(mesh,x,y,z,w):
    across,down=12,9
    step=across+1
    points=[]
    for j in range(down+1):
        t=j/down
        bend=min(t*4,1)*pi/2
        for i in range(across+1):
            u=i/across
            pleat=(.028*sin(u*5*pi+t)+.010*cos(u*13*pi-t))*t
            edge=(.058+.019*sin(u*7*pi))*t**6
            points.append((x+w*u+.024*sin(t*pi+u*5)*t,
                           y+.101*cos(bend)-.077+pleat,
                           z-.098*sin(bend)-.48*t-edge))
    for j in range(down):
        for i in range(across):
            a=j*step+i
            quad=[points[k] for k in (a,a+1,a+step+1,a+step)]
            mesh.prism(quad,(0,.012,0),"cloth2" if i in (0,across-1) else "cloth1")
    for side in (.15,.85):
        column=round(side*across)
        edge=[Vector(points[j*step+column])-Vector((0,.009,0)) for j in range(down+1)]
        mesh.curve(edge,.007,"cord",end_scale=.7,sides=5)


def lantern(mesh,x,y,z,scale,collection,bracket=0):
    s=scale
    center=Vector((x,y,z))
    def t(u,v,w):
        return tuple(center+Vector((u,v,w))*s)
    rings=[(0,.044),(.082,.083),(.126,.109),(.39,.163),(.48,.16)]
    mesh.profile(t(0,0,0),[(a*s,b*s) for a,b in rings],"lantern glass",sides=6)
    for p,r in [(.08,.095),(.13,.117),(.459,.173),(.500,.171)]:
        mesh.profile(t(0,0,p),[(0,r*s),(.035*s,r*s)],"iron",sides=6)
    for i in range(6):
        a=tau*i/6
        mesh.beam(t(.109*cos(a),.109*sin(a),.12),t(.163*cos(a),.163*sin(a),.487),
                  .020*s,.022*s,"iron",roll=(1,1,0),bevel=.003)
    mesh.profile(t(0,0,.49),[(0,.176*s),(.056*s,.162*s),(.151*s,.049*s),
                                    (.174*s,.028*s)],"iron",sides=8)
    ring=[t(.045*cos(i*tau/16),0,.700+.050*sin(i*tau/16)) for i in range(17)]
    mesh.curve(ring,.015*s,"bronze")
    if bracket:
        anchor=t(.31*bracket,.27,.68)
        path=[anchor,t(.21*bracket,.19,.80),t(.10*bracket,.08,.82),t(0,.016,.757)]
        mesh.curve(path,.028*s,"iron")
        mesh.profile(anchor,[(0,.062*s),(.047,.054*s)],"iron",sides=9,axis=(0,-1,0))
    else:
        for i in range(3):
            mesh.profile(t(0,0,.747+i*.05),[(0,.022*s),(.042*s,.021*s)],"iron",sides=7)
    light=bpy.data.lights.new("Warm flame","POINT")
    light.energy=39*s
    light.color=(1,.63,.31)
    light.shadow_soft_size=.185*s
    glow=bpy.data.objects.new("Warm flame",light)
    collection.objects.link(glow)
    glow.location=t(0,-.25,.31)


def catmull(a,b,c,d,t):
    return .5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)


def leaf(mesh,base,heading,normal,length,width,rng,shaded=False):
    tangent=Vector(heading).normalized()
    normal=Vector(normal).normalized()
    across=normal.cross(tangent).normalized()
    normal=tangent.cross(across).normalized()
    silhouette=[(0,0),(.16,-.37),(.34,-.23),(.56,-.56),(.65,-.23),(1,-.005),
                (.70,.22),(.56,.51),(.36,.25),(.17,.35)]
    curl=rng.uniform(-.16,.22)
    outline=[tuple(base+tangent*(u*length)+across*(v*width)
                   +normal*(length*(curl*u*u-.14*abs(v)))) for u,v in silhouette]
    ridge=[tuple(base+tangent*(u*length)+normal*(length*(.10+curl*u*u))) for u in [.31,.59,.78]]
    indices=[(0,1,10),(1,2,10),(2,3,11),(2,11,10),(3,4,11),(4,5,12),(4,12,11),
             (5,6,12),(6,7,11),(6,11,12),(7,8,11),(8,9,10),(8,10,11),(9,0,10)]
    mat=rng.choice([1,3,5] if shaded else [0,1,2,4,5])
    mesh.add(outline+ridge,indices,[f"ivy{mat}"]*len(indices),smooth=True)
    if length>.16:
        mesh.curve([base,*map(Vector,ridge),Vector(outline[5])],length*.013,"vein",
                   end_scale=.36,sides=4)


def ivy(mesh,stem,normal,rng,spacing=.22,scale=1):
    anchor=list(map(Vector,stem))
    outward=Vector(normal).normalized()
    path=[catmull(anchor[max(0,i-1)],a,b,anchor[min(i+2,len(anchor)-1)],j/7)
          for i,(a,b) in enumerate(zip(anchor,anchor[1:])) for j in range(7)]
    path.append(anchor[-1])
    mesh.curve(path,.021*scale,"ivy stem",end_scale=.36)
    advance=rng.uniform(.05,spacing)
    traveled=0
    side=rng.choice([-1,1])
    for a,b in zip(path,path[1:]):
        length=(b-a).length
        while traveled+length>=advance and length>.001:
            tip=a.lerp(b,(advance-traveled)/length)
            tangent=(b-a).normalized()
            axis=outward.cross(tangent).normalized()
            side=side if rng.random()<.30 else -side
            spur=axis*side*rng.uniform(.10,.27)*scale+tangent*rng.uniform(.04,.15)
            joint=tip+spur*.58+outward*.045
            end=tip+spur+outward*rng.uniform(.045,.108)*scale
            mesh.curve([tip,joint,end],.013*scale,"ivy stem",end_scale=.45)
            count=rng.choice([2,2,3,3,4])
            for i in range(count):
                p=end if i==0 else joint.lerp(end,rng.uniform(.13,.95))
                grow=(tangent*rng.uniform(.23,.72)+axis*rng.uniform(-.85,.78)
                      +Vector((0,0,-.53))+outward*rng.uniform(-.12,.28))
                n=outward+Vector((rng.uniform(-.26,.26),rng.uniform(-.24,.24),rng.uniform(-.18,.53)))
                if n.cross(grow).length<.067: grow+=axis*.23
                petiole=p+grow.normalized()*rng.uniform(.031,.069)
                mesh.curve([p,petiole],.006*scale,"ivy stem",end_scale=.61,sides=5)
                blade=rng.uniform(.14,.28)*scale
                leaf(mesh,petiole,grow,n,blade,blade*rng.uniform(.70,.96),rng,shaded=i>1)
            advance+=spacing*rng.uniform(.52,1.52)
        traveled+=length


def dress(mats,collection):
    rng=Random(17091)
    props,canvases,plants=[Mesh(n) for n in ("Market, bottles and lanterns","Curved awnings","Ivy, petioles and street plants")]
    f=Frame(0,LEFT.y-.20)
    cloth(canvases,f,-4.75,3.98,3.90,.96,.46,rng,panels=8)
    side=Frame(-.93,-1.34,side=True)
    cloth(canvases,side,.16,3.24,1.64,.59,.38,rng,panels=4)
    stall(props,-4.08,-1.78,.45,2.77,.57,1.23,rng)
    bottle_shelf(props,-4.03,-1.42,2.04,1.14,rng)
    counter_runner(canvases,-2.16,-1.82,1.774,.53)
    for a in [-2.46,-1.56]:
        props.profile((a,-1.63,1.78),[(0,.095),(.043,.124),(.12,.164),(.136,.17)],
                      "ceramic",sides=13)
    x,y,z,w,_,_=ENTRY
    inner=Frame(0,y+.61)
    cloth(canvases,inner,x+.13,z+2.42,1.07,.58,.47,rng,panels=4)
    stall(props,x+.23,y+.31,z,1.06,.53,.85,rng)
    bottle_shelf(props,x-.82,y+.71,z+1.23,.57,rng)
    props.block(x-1.11,y+.95,z,.12,.15,3.63,"beam1")
    props.block(x+1.05,y+.94,z,.12,.15,3.65,"beam1")
    for i in range(12):
        props.block(x-1.22+i*.2,y+1.03,z,.19,.10,3.35,f"plank{rng.randrange(5)}",bevel=.013)
    lantern(props,-2.16,-2.37,2.69,.75,collection)
    lantern(props,.67,-1.62,2.89,.83,collection,bracket=-1)
    lantern(props,3.94,-1.60,2.91,.89,collection,bracket=1)
    lantern(props,x-.40,y+.18,z+1.95,.58,collection)
    for spec in [(-4.52,-2.28,.43,.365,1.09,False),(-.42,-1.42,.43,.33,.79,True),
                 (3.99,-1.26,.43,.37,1.10,True)]:
        barrel(props,*spec[:-1],rng,fruit=spec[-1])
    for spec in [(-3.87,-2.45,.42,.68,.51,.51,True),(-.84,-2.12,.42,.79,.63,.64,False),
                 (3.30,-2.40,.42,.59,.52,.45,True),(3.43,-2.29,.87,.33,.29,.15,True)]:
        crate(props,*spec[:-1],rng,open_top=spec[-1])
    props.block(-4.1,-1.76,4.91,1.82,.31,.17,"beam2",bevel=.037)
    for i in range(3):
        center=(4.53+i*.15,.06+.095*i,.43)
        props.profile(center,[(0,.125),(.12,.22),(.29,.176),(.48,.073),(.53,.087)],"sack",sides=13)
    for stem,normal,spacing,scale in [
        ([(-2.39,-1.68,5.09),(-3.14,-1.79,4.97),(-3.69,-1.84,4.84),(-4.11,-1.77,4.46)],(0,-1,.3),.20,1.04),
        ([(-3.80,-1.61,5.05),(-4.64,-1.61,5.03),(-4.90,-1.62,4.66),(-5.00,-1.61,3.86),(-4.97,-1.69,3.16)],(0,-1,.18),.235,1.11),
        ([(-1.48,-1.75,6.45),(-1.16,-1.75,6.07),(-.86,-1.72,5.78),(-.58,-1.69,5.32),(-.32,-1.69,4.92),(-.36,-1.69,4.47)],(0,-1,.28),.24,1.02),
        ([(3.04,-.77,6.37),(3.56,-.74,6.19),(3.82,-.94,5.70),(4.20,-.94,5.09),(4.36,-.94,4.45)],(.32,-1,.19),.19,1.16),
        ([(4.12,-1.37,6.01),(4.34,-1.38,5.76),(4.52,-1.24,5.38),(4.61,-1.05,4.90)],
          (.42,-1,.14),.21,1.04),
        ([(3.33,-.77,6.18),(3.23,-.83,6.37),(2.99,-.82,6.39),(2.81,-.74,6.16)],
          (0,-1,.28),.19,.94),
        ([(-3.29,-1.86,4.94),(-3.55,-1.90,4.79),(-3.62,-1.87,4.48),(-3.69,-1.80,4.29)],
          (.08,-1,.17),.20,.85),
        ([(4.30,-.95,5.18),(4.50,-.92,4.70),(4.67,-.74,4.19),(4.65,-.43,3.52),
          (4.72,-.39,2.72),(4.61,-.58,2.04),(4.69,-.45,1.28),(4.58,-.34,.66)],(.85,-.54,.18),.24,1.14),
        ([(4.70,-.47,3.77),(4.76,-.28,3.33),(4.74,.06,2.89)],(1,-.1,.19),.24,.83),
        ([(-4.76,-2.17,1.23),(-5.06,-2.15,1.07),(-5.12,-2.22,.69)],(0,-1,.24),.17,.77),
    ]:
        ivy(plants,stem,normal,rng,spacing=spacing,scale=scale)
    for _ in range(28):
        x=rng.uniform(-5.25,4.88)
        y=rng.uniform(-2.93,-2.44) if x<4.56 else rng.uniform(-1.89,3.70)
        for _ in range(rng.randint(2,5)):
            dx=rng.uniform(-.137,.142)
            dy=rng.uniform(-.11,.12)
            base=Vector((x,y,.411))
            tip=base+Vector((dx,dy,rng.uniform(.055,.175)))
            mid=base.lerp(tip,.46)+Vector((.008,0,.022))
            plants.add([base,mid+Vector((.017,0,0)),tip,mid-Vector((.011,0,0))],
                       [(0,1,2,3)],"grass")
    for batch in [props,canvases,plants]:
        batch.finish(mats,collection)
