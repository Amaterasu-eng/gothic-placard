"""Dimensioned masonry, framed infill, true openings, and layered slate roofs."""
from dataclasses import dataclass, replace
from math import atan2, cos, pi, sin, sqrt, tau
from random import Random

from mathutils import Vector

from geom import Frame, Mesh
from layout import BASE, CHIMNEYS, ENTRY, LEFT, LINK, RIGHT, TURRETS, roof_shell


@dataclass(frozen=True)
class Opening:
    x: float
    z: float
    w: float
    spring: float
    rise: float

    @property
    def top(self):
        return self.z+self.spring+self.rise

    @property
    def radius_offset(self):
        half=self.w/2
        return (self.rise**2-half**2)/(2*half)

    def half_at(self, z):
        above=z-self.z-self.spring
        if above <= 0:
            return self.w/2
        c=self.radius_offset
        return max(0,sqrt(max(0,(self.w/2+c)**2-above**2))-c)

    def head_at(self, x):
        if self.rise==0:
            return self.z+self.spring
        c=self.radius_offset
        return self.z+self.spring+sqrt(max(0,(self.w/2+c)**2-(abs(x-self.x)+c)**2))

    def arch(self, segments=12):
        c=self.radius_offset
        radius=self.w/2+c
        angle=atan2(self.rise,c)
        left=[]
        for i in range(segments+1):
            t=angle*i/segments
            left.append((self.x+c-radius*cos(t),self.z+self.spring+radius*sin(t)))
        return left+[(2*self.x-u,z) for u,z in left[-2::-1]]

    def outline(self):
        return [(self.x-self.w/2,self.z),(self.x+self.w/2,self.z),*reversed(self.arch())]


def wall_core(mesh, f, u, z, w, h, holes, depth=.27, material="mortar"):
    """Build the backing with arch-shaped voids, independently of face stones."""
    if not holes:
        mesh.block(u,0,z,w,depth,h,material,bevel=.004,frame=f)
        return
    axis=Vector(f(0,depth,0))-Vector(f(0,0,0))
    edges={round(u,7),round(u+w,7)}
    for op in holes:
        edges.update(round(x,7) for x,_ in op.arch() if u<x<u+w)
    edges=sorted(edges)
    for left,right in zip(edges,edges[1:]):
        if right-left<.0001:
            continue
        middle=(left+right)*.5
        low_left=low_right=z
        for op in sorted(holes,key=lambda opening:opening.z):
            if abs(middle-op.x)>=op.w/2:
                continue
            if min(op.z-low_left,op.z-low_right)>.001:
                mesh.prism([f(left,0,low_left),f(right,0,low_right),
                            f(right,0,op.z),f(left,0,op.z)],axis,material)
            low_left,low_right=op.head_at(left),op.head_at(right)
        mesh.prism([f(left,0,low_left),f(right,0,low_right),
                    f(right,0,z+h),f(left,0,z+h)],axis,material)


def courses(mesh, f, u, z, w, h, rng, holes=(), row=.29, unit=.48, depth=.14, group="ashlar"):
    rows=max(1,round(h/row))
    joints=[z]+[z+i*h/rows+rng.uniform(-.041,.041)*h/rows for i in range(1,rows)]+[z+h]
    for i,(base,top) in enumerate(zip(joints,joints[1:])):
        gaps=[]
        for op in holes:
            if top>op.z and base<op.top:
                half=op.half_at(max(base,op.z))+.004
                gaps.append((op.x-half,op.x+half))
        spans=[]
        cursor=u
        for start,end in sorted(gaps):
            if start>cursor:
                spans.append((cursor,min(start,u+w)))
            cursor=max(cursor,end)
        if cursor<u+w:
            spans.append((cursor,u+w))
        for start,end in spans:
            k=0
            while end-start>.028:
                span=rng.uniform(.72,1.22)*unit
                if k==0 and i%2: span*=.60
                if end-start<span+unit*.34: span=end-start
                bevel=rng.uniform(.018,.049)
                mesh.block(start+.010,-depth+rng.uniform(-.018,.016),base+.009,span-.020,depth+.035,
                           top-base-.018,f"{group}{rng.randrange(6)}",bevel=bevel,frame=f,rng=rng)
                start+=span
                k+=1


def stone_wall(mesh, f, u, z, w, h, rng, openings=(), *, row=.29, unit=.48):
    wall_core(mesh,f,u,z,w,h,openings)
    courses(mesh,f,u,z,w,h,rng,openings,row=row,unit=unit)


def molded_arch(mesh, f, op, thickness, front, depth, rng, *, carved=True, stone="edge"):
    inner=op.arch(12)
    outer=replace(op,w=op.w+thickness*2,rise=op.rise+thickness*.92).arch(12)
    direction=Vector(f(0,depth,0))-Vector(f(0,0,0))
    for j in range(len(inner)-1):
        inset=.055 if carved else 0
        a,b=Vector(inner[j]),Vector(inner[j+1])
        c,e=Vector(outer[j]),Vector(outer[j+1])
        quad=[a.lerp(b,inset),c.lerp(e,inset),c.lerp(e,1-inset),a.lerp(b,1-inset)]
        shade=f"ashlar{rng.randrange(6)}" if carved else stone
        d=front+rng.uniform(-.014,.014) if carved else front
        mesh.prism([f(p.x,d,p.y) for p in quad],direction,shade)
    for sign in (-1,1):
        u=op.x+sign*(op.w/2+thickness*.5)
        if carved:
            courses(mesh,f,u-thickness/2,op.z,thickness,op.spring,rng,row=.24,unit=thickness,
                    depth=abs(front))
        else:
            mesh.block(u-thickness/2,front,op.z,thickness,depth,op.spring,stone,bevel=.012,frame=f)
    if carved:
        molding=[f(u,front-.023,z) for u,z in inner]
        mesh.curve(molding,thickness*.145,"cap",sides=6)


def quatrefoil(mesh,f,x,z,r,depth,mat="edge",tube=.026):
    points=[]
    for i in range(65):
        t=tau*i/64
        rr=r*(.76+.22*cos(t*4))
        points.append(f(x+cos(t)*rr,depth,z+sin(t)*rr))
    mesh.curve(points,tube,mat,sides=7)


def window(mesh,f,op,rng,glass="blue glass",*,stone=True,blind=False):
    for inset,size,dep in [(.035,.12,-.22),(.015,.055,-.26)]:
        rim=replace(op,w=op.w+inset*2,rise=op.rise+inset)
        molded_arch(mesh,f,rim,size,dep,.19,rng,carved=stone and inset>.02,
                    stone="edge" if stone else "beam2")
    shade=(-.036 if f.side else .14) if not blind else .17
    mat="recess" if blind else glass
    direction=Vector(f(0,.026,0))-Vector(f(0,0,0))
    mesh.prism([f(u,shade,z) for u,z in op.outline()],direction,mat)
    for left in [op.x-op.w/2,op.x+op.w/2-.022]:
        mesh.block(left,-.16,op.z,.024,.33,op.spring,"mortar",bevel=.004,frame=f)
    mesh.block(op.x-op.w/2-.105,-.30,op.z-.082,op.w+.21,.47,.093,
               "cap" if stone else "beam2",bevel=.018,frame=f)
    if blind:
        recess=Frame(f.x-.16,f.y,f.z,True) if f.side else Frame(f.x,f.y+.16,f.z)
        courses(mesh,recess,op.x-op.w*.41,op.z+.045,op.w*.82,op.spring-.045,rng,row=.22,
                unit=.33,depth=.015)
        return
    dep=shade-.044
    for x in [op.x-op.w*.265,op.x,op.x+op.w*.265]:
        top=op.head_at(x)-.038
        mesh.beam(f(x,dep,op.z+.018),f(x,dep,top),.028,.042,"iron",roll=(1,1,0),bevel=.006)
    for t in [.27,.52,.76]:
        v=op.z+op.spring*t
        mesh.beam(f(op.x-op.w*.48,dep,v),f(op.x+op.w*.48,dep,v),.018,.034,"iron",roll=(1,1,0))
    for sign in (-1,1):
        c=op.x+sign*op.w*.238
        minor=Opening(c,op.z,op.w*.46,op.spring*.97,op.rise*.63)
        mesh.curve([f(u,dep-.021,z) for u,z in minor.arch(7)],.017,"edge")
    if op.rise>.32:
        quatrefoil(mesh,f,op.x,op.z+op.spring+op.rise*.54,op.w*.178,dep-.045,"edge",.016)
    if glass=="warm glass":
        for i in range(-4,5):
            for sign in [-1,1]:
                start=i*.19
                a=max(0,(op.w/2-.02+start)/(abs(sign)*.65)) if sign<0 else max(0,(-op.w/2+.02-start)/.65)
                b=min(op.spring,(op.w/2-.02-start)/.65) if sign>0 else min(op.spring,(op.w/2-.02+start)/.65)
                if sign<0: a=max(0,(start-op.w/2+.02)/.65)
                if b-a>.05:
                    mesh.beam(f(op.x+start+sign*.65*a,dep-.016,op.z+a),
                              f(op.x+start+sign*.65*b,dep-.016,op.z+b),.012,.013,"bronze")


def timber_panels(mesh,f,u,z,w,h,rng,holes=(),divisions=4,rails=2,brace=True):
    division=w/round(w/.19)
    for i in range(round(w/.19)):
        start=u+i*division
        slabs=[(z,z+h)]
        for op in holes:
            position=start+division*.5
            if abs(position-op.x)<op.w/2:
                slabs=[(z,min(op.z,z+h)),(max(op.head_at(position),z),z+h)]
        for base,top in slabs:
            if top-base>.024:
                mesh.block(start+.007,.016+rng.uniform(-.016,.031),base,division-.014,.12,top-base,
                           f"plank{rng.randrange(5)}",bevel=.014,frame=f,rng=rng)
    for i in range(divisions+1):
        v=u+i*w/divisions
        if not any(abs(v-op.x)<op.w*.51 and op.z<z+h and op.top>z for op in holes):
            mesh.beam(f(v,-.125,z),f(v+rng.uniform(-.035,.035),-.125,z+h),.16,.22,
                      f"beam{rng.randrange(4)}",roll=(1,1,0))
    for level in range(rails+1):
        v=z+h*level/rails
        if not any(op.z<v<op.top for op in holes):
            mesh.beam(f(u,-.142,v),f(u+w,-.142,v-.026),.18,.24,
                      "beam1",roll=(1,1,0))
    if brace:
        bay=w/divisions
        for i in range(divisions):
            for j in range(rails):
                low,high=z+j*h/rails+.095,z+(j+1)*h/rails-.095
                us=u+i*bay+.081
                if any(us+bay>op.x-op.w*.53 and us<op.x+op.w*.53 and high>op.z and low<op.top for op in holes):
                    continue
                ends=[(us,low),(us+bay*.86,high)] if (i+j)%2 else [(us+bay*.86,low),(us,high)]
                mesh.beam(*(f(a,-.127,b) for a,b in ends),.132,.17,"beam0",roll=(1,1,0))


def gables(wood,trim,wing,rng):
    for y in (wing.y-.018,wing.y+wing.d-.12):
        f=Frame(0,y)
        front=y<wing.y+.5 and wing is not LINK
        major=wing is RIGHT
        base=wing.eave-.04
        top=wing.roof(-1,y,0)[2]
        op=Opening(wing.center+.02,base+(.89 if major else .48),.60 if major else .67,
                   (top-base)*(.219 if major else .277),(top-base)*(.166 if major else .201))
        count=round(wing.w/.167)
        for i in range(count):
            u=wing.x+i*wing.w/count
            pos=u+.5*wing.w/count
            slope=abs(pos-wing.center)/(wing.w/2+wing.verge)
            head=wing.roof(-1,y,slope)[2]-.069
            spans=[(base,head)]
            if front and abs(pos-op.x)<op.w/2:
                spans=[(base,op.z),(op.head_at(pos),head)]
            for low,high in spans:
                if high>low+.015:
                    wood.block(u+.008,.026,low,wing.w/count-.016,.19,high-low,
                               f"plank{rng.randrange(5)}",bevel=.013,frame=f,rng=rng)
        wood.beam(f(wing.x,-.14,base),f(wing.x+wing.w,-.14,base+.035),.23,.25,"beam1")
        if front:
            wood.beam(f(wing.center-wing.w*.37,-.128,base+.29),
                      f(wing.center+wing.w*.37,-.128,base+.31),.13,.205,"beam0")
            for sign in (-1,1):
                k=wing.center+sign*wing.w*.35
                inner=wing.center+sign*wing.w*.23
                wood.beam(f(k,-.147,base+.06),f(inner,-.12,base+wing.rise*.53),
                          .14,.19,"beam0")
                wood.beam(f(k,-.13,base+wing.rise*.33),f(inner+sign*.08,-.13,base+wing.rise*.33),
                          .13,.185,"beam2")
                shoulder=wing.center+sign*wing.w*.129
                wood.beam(f(inner,-.141,base+.23),f(shoulder,-.132,base+wing.rise*.47),
                          .107,.17,"beam1")
            upper=op.top+.13
            wood.beam(f(wing.center,-.12,upper),f(wing.center,-.115,top-.11),.144,.19,"beam0")
            window(trim,f,op,rng)


def finial(mesh, xyz, h, mat="iron"):
    mesh.profile(xyz,[(0,h*.23),(h*.1,h*.23),(h*.16,h*.17),(h*.31,h*.097),
                      (h*.38,h*.077),(h*.45,h*.113),(h*.51,h*.11),(h*.57,h*.067),
                      (h*.72,h*.044),(h*.78,h*.053),(h,.007)],mat,sides=10)


def tiles(mesh,wood,wing,rng):
    roof_shell(mesh,wing,"recess")
    start=wing.y-wing.verge
    end=start+wing.d+wing.verge*2
    count=20 if wing is RIGHT else 17 if wing is LEFT else 10
    for side in (-1,1):
        normal=Vector((side*wing.rise,0,wing.w/2+wing.verge)).normalized()
        for row in range(count):
            t=row/count
            lower=min(1+.016,(row+1.29)/count)
            y=start+.032
            if row%2: first=.19
            else: first=.31
            while y<end-.033:
                span=min(first,end-.029-y)
                first=rng.uniform(.25,.42)
                if span<.10: break
                bow=rng.uniform(-.008,.007)
                lead=span*rng.uniform(.34,.72)
                face=[(y+.01,t),(y+span-.008,t+bow),
                      (y+span-.004,lower-.014),(y+span-.034,lower-.002),
                      (y+lead+.022,lower+.001),(y+lead,lower-rng.uniform(.0,.015)),
                      (y+.023,lower),(y+.004,lower-.013)]
                lift=rng.uniform(.013,.035)+(row%2)*.009
                profile=[tuple(Vector(wing.roof(side,u,v))+normal*(lift+(v-t)*.18)) for u,v in face]
                finish=f"slate{rng.randrange(6)}"
                mesh.prism(profile,normal*rng.uniform(.041,.074),"edge",end=finish)
                y+=span
        for y in (start,end):
            bands=[Vector(wing.roof(side,y,i/18)) for i in range(19)]
            for a,b in zip(bands,bands[1:]):
                wood.beam(a-Vector((0,0,.063)),b-Vector((0,0,.063)),.20,.135,"beam2",bevel=.031)
                wood.beam(a-Vector((0,.052,.162)),b-Vector((0,.052,.162)),.115,.11,"beam0",bevel=.018)
        count_brackets=round((end-start)/.45)
        for i in range(1,count_brackets):
            y=start+(end-start)*i/count_brackets
            outside=Vector(wing.roof(side,y,.994))-Vector((0,0,.11))
            inside=outside+Vector((-side*.42,0,-.52))
            wood.beam(inside,outside,.142,.135,"beam0",roll=(0,1,0))
            wood.curve([inside,inside.lerp(outside,.35)+Vector((0,0,.063)),outside],
                       .043,"beam2",sides=5)
    ridge=[Vector(wing.roof(-1,start+(end-start)*i/16,0))+Vector((0,0,.088)) for i in range(17)]
    mesh.curve(ridge,.115,"edge",sides=9)
    for i,p in enumerate(ridge[1:-1:2]):
        finial(mesh,p,.20+i%3*.026)
    if wing is not LINK:
        finial(mesh,ridge[0],.70 if wing is RIGHT else .64)
        p=wing.roof(-1,start,0)
        wood.block(p[0]-.098,p[1]-.106,p[2]-.233,.196,.24,.31,"beam1",bevel=.043)
        mesh.profile((p[0],p[1]-.111,p[2]-.055),[(0,.044),(.018,.038)],
                     "edge",sides=9,axis=(0,-1,0))


def chimney(mesh,x,y,z,w,d,h,pipes,rng):
    for frame,span in ((Frame(x,y),w),(Frame(x+w,y,side=True),d),
                       (Frame(x,y+d),w),(Frame(x,y,side=True),d)):
        courses(mesh,frame,0,z,span,h,rng,row=.29,unit=.31,depth=.043)
    mesh.block(x,y,z,w,d,h,"ashlar1",bevel=.035)
    for offset,span in [(0,.13),(.13,.21)]:
        mesh.block(x-span/2,y-span/2,z+h+offset,w+span,d+span,.14,"cap",bevel=.024)
    for i in range(pipes):
        u=x+w*(i+1)/(pipes+1)
        v=y+d*(.34 if i%2 else .65)
        ht=.44+(i%2)*.16
        mesh.profile((u,v,z+h+.22),[(0,.108),(.076,.124),(.12,.094),(ht,.092),
                                  (ht+.012,.119),(ht+.071,.128)],"edge",sides=12)


def turret(stone,ornament,x,y,w,d,h,rng):
    z=.42
    for lift,extra in [(0,.26),(.13,.20),(.29,.11)]:
        stone.block(x-extra/2,y-extra/2,z+lift,w+extra,d+extra,.145,"ashlar4",bevel=.031)
    stone.block(x,y,z+.38,w,d,h-z-.38,"ashlar1",bevel=.044)
    for f,span in [(Frame(x,y),w),(Frame(x+w,y,side=True),d)]:
        courses(stone,f,0,z+.41,span,h-z-.42,rng,row=.31,unit=.48,depth=.068)
    for level in [.91,2.1,4.12,h-.14]:
        stone.block(x-.056,y-.054,level,w+.11,d+.112,.13,"cap",bevel=.022)
    # The pinnacle shell leaves an open miniature arcade between its corner posts.
    setback=.079
    tower=h+.76
    for a in [x+setback,x+w-setback-.067]:
        for b in [y+setback,y+d-setback-.067]:
            ornament.block(a,b,h,.067,.067,tower-h,"edge",bevel=.015)
    for face,span in [(Frame(x,y+setback),w),(Frame(x+w-setback,y,side=True),d)]:
        op=Opening(span*.5,h+.13,span*.48,.30,.21)
        molded_arch(ornament,face,op,.068,-.035,.098,rng,carved=False)
    ornament.block(x+.023,y+.022,tower-.075,w-.046,d-.045,.122,"cap",bevel=.031)
    p=(x+w/2,y+d/2,tower+.02)
    ornament.profile(p,[(0,w*.66),(.19,w*.47),(.61,w*.18),(.74,.017)],"slate1",sides=4)
    for angle in [0,pi/2,pi,pi*1.5]:
        r=w*.66
        ornament.curve([(p[0]+r*cos(angle),p[1]+r*sin(angle),p[2]),
                        (p[0]+r*.64*cos(angle),p[1]+r*.64*sin(angle),p[2]+.25),
                        (p[0]+r*.22*cos(angle),p[1]+r*.22*sin(angle),p[2]+.58),
                        (p[0],p[1],p[2]+.73)],.018,"edge",sides=5)
    finial(ornament,(p[0],p[1],p[2]+.71),.285)


def portal(stone,ornament,rng):
    x,y,z,w,spring,rise=ENTRY
    op=Opening(x,z,w,spring,rise)
    f=Frame(0,y)
    # Extra-thick facing around the opening bridges the inset shop and the street.
    wall_core(stone,f,x-w*.71,z-.12,w*1.42,spring+rise+.27,[op],depth=.65,material="ashlar1")
    for extra,thick,dep in [(.45,.24,-.085),(.235,.13,-.195),(.085,.108,-.285),(0,.049,-.343)]:
        band=replace(op,w=w+2*extra,rise=rise+extra*.84)
        molded_arch(stone,f,band,thick,dep,.30,rng)
    for sign in (-1,1):
        u=x+sign*(w/2+.36)
        ornament.profile(f(u,-.359,z),[(0,.16),(.11,.16),(.16,.105),(.22,.082),
                                       (spring-.14,.082),(spring-.067,.12),(spring+.054,.13)],"cap")
        ornament.block(u-.164,-.50,z-.107,.328,.333,.164,"ashlar2",bevel=.029,frame=f)
    left=z+spring+rise*.50
    peak=z+spring+rise+.86
    near=y-.16
    for sign in (-1,1):
        endpoint=(x+sign*w*.74,near,left)
        high=(x,near,peak)
        ornament.beam(endpoint,high,.20,.43,"edge")
        ornament.beam((endpoint[0],near-.27,left+.01),(x,near-.27,peak+.035),.092,.15,"cap")
    head=replace(op,w=op.w+.69,rise=op.rise+.27)
    across=[(x-w*.74,left),*[(u,max(left,v)) for u,v in head.arch()],(x+w*.74,left)]
    crown=[(x-w*.74,left),(x,peak-.052),(x+w*.74,left)]
    stone.prism([(u,near+.022,v) for u,v in crown+across[-2:0:-1]],(0,.20,0),"ashlar3")
    # Open tracery is recessed behind the layered arch.
    for sign in (-1,1):
        minor=Opening(x+sign*w*.235,z+spring-.04,w*.469,.46,rise*.52)
        ornament.curve([f(u,.36,v) for u,v in minor.arch(14)],.038,"edge",sides=8)
    quatrefoil(ornament,f,x,z+spring+rise*.62,.32,.115,"cap",.037)
    quatrefoil(ornament,Frame(0,near),x,peak-.38,.195,-.021,"recess",.039)
    quatrefoil(ornament,Frame(0,near),x,peak-.38,.219,-.031,"cap",.013)
    finial(ornament,(x,near-.04,peak+.05),.37)
    for i in range(4):
        sy=y-(4-i)*.289
        width=w+.85-(i*.145)
        step_h=.43+(i+1)*.13
        edges=[x-width/2]+[x-width/2+width*k/5+rng.uniform(-.065,.065) for k in range(1,5)]+[x+width/2]
        for a,b in zip(edges,edges[1:]):
            stone.block(a+.008,sy,.43,b-a-.016,.338,step_h-.43,
                        f"paver{rng.randrange(6)}",bevel=.038,rng=rng)
    stone.block(x-w*.58,y-.18,.43,w*1.16,1.35,.526,"ashlar2",bevel=.044)


def plinth(mesh,rng):
    x,y,w,d=BASE
    mesh.block(x+.026,y+.031,.036,w-.052,d-.064,.33,"mortar",bevel=.073)
    rows=round(d/.43)
    for i in range(rows):
        yy=y+i*d/rows
        u=x+(0 if i%2 else -.245)
        while u<x+w-.019:
            span=min(rng.uniform(.40,.63),x+w-u)
            a=max(u,x)
            if u+span-a>.040:
                outer=i in (0,rows-1) or a<x+.36 or u+span>x+w-.28
                mesh.block(a+.013,yy+.013,.07 if outer else .302,u+span-a-.022,d/rows-.025,
                           .349 if outer else .114,f"paver{rng.randrange(6)}",
                           bevel=rng.uniform(.028,.057),rng=rng)
            u+=span


def build_architecture(mats,collection):
    rng=Random(139419)
    stone,wood,roof,trim,street=[Mesh(name) for name in
        ["Ashlar and recessed wall construction","Structural timber and board infill","Lapped slate roof",
         "Moldings, glazing and tracery","Beveled cobblestone plinth"]]
    plinth(street,rng)
    front=Frame(0,LEFT.y)
    left_side=Frame(LEFT.x+LEFT.w,LEFT.y,side=True)
    windows=[Opening(-4.48,.91,.37,.76,.35),Opening(-1.27,.91,.43,.82,.39)]
    stall_opening=Opening(-2.87,.43,2.52,2.79,0)
    timber_panels(wood,front,LEFT.x,.43,LEFT.w,LEFT.eave-.43,rng,
                  [*windows,stall_opening],divisions=4,rails=2)
    timber_panels(wood,Frame(0,LEFT.y+.44),-4.13,.43,2.52,2.83,rng,divisions=2,brace=False)
    for u in [-4.16,-1.58]:
        wood.beam(front(u,-.15,.42),front(u,-.15,3.38),.167,.25,"beam0")
    wood.beam(front(-4.18,-.147,3.25),front(-1.56,-.147,3.26),.195,.23,"beam0")
    for op in windows:
        window(trim,front,op,rng,"warm glass",stone=False)
    sidewindows=[Opening(.43,.88,.40,.91,.37),Opening(1.38,.88,.45,.91,.38)]
    timber_panels(wood,left_side,0,.43,LEFT.d,LEFT.eave-.43,rng,sidewindows,divisions=4,rails=2)
    for op in sidewindows:
        window(trim,left_side,op,rng,"warm glass",stone=False)
    timber_panels(wood,Frame(0,LEFT.y+LEFT.d),LEFT.x,.43,LEFT.w,LEFT.eave-.43,rng)
    timber_panels(wood,Frame(LEFT.x,LEFT.y,side=True),0,.43,LEFT.d,LEFT.eave-.43,rng)
    timber_panels(wood,Frame(0,LINK.y),LINK.x,.43,LINK.w,LINK.eave-.43,rng,divisions=2)
    timber_panels(wood,Frame(0,LINK.y+LINK.d),LINK.x,.43,LINK.w,LINK.eave-.80,rng,divisions=2)

    front=Frame(0,RIGHT.y)
    end=Frame(RIGHT.x+RIGHT.w,RIGHT.y,side=True)
    back=Frame(0,RIGHT.y+RIGHT.d-.25)
    x,y,z,w,spring,rise=ENTRY
    entry=Opening(x,z,w,spring,rise)
    stone_wall(stone,front,RIGHT.x,.43,RIGHT.w,RIGHT.eave-.43,rng,[entry])
    stone_wall(stone,back,RIGHT.x,.43,RIGHT.w,RIGHT.eave-.71,rng)
    stone_wall(stone,Frame(RIGHT.x+.21,RIGHT.y,side=True),0,.43,RIGHT.d,RIGHT.eave-.63,rng)
    blue=[Opening(1.38,3.54,.78,1.01,.71),Opening(3.12,3.54,.77,1.01,.67)]
    blind=[Opening(1.36,1.35,.86,.98,.44),Opening(3.05,1.35,.86,.98,.44)]
    stone_wall(stone,end,0,.43,RIGHT.d,RIGHT.eave-.53,rng,blue+blind)
    for op in blue:
        window(trim,end,op,rng)
    for op in blind:
        window(trim,end,op,rng,blind=True)
    for z in [1.01,3.13,3.28,5.48]:
        stone.block(.017,-.252,z,RIGHT.d-.02,.34,.13,"ashlar4",bevel=.039,frame=end)
    for u in [.43,2.29,4.14]:
        for z,extension in [(1.19,.13),(3.36,.135),(5.30,.16)]:
            stone.block(u-.16,-.295,z,.32,.40,extension,"cap",bevel=.031,frame=end)
        courses(stone,end,u-.114,1.32,.228,3.97,rng,row=.32,unit=.28,depth=.242)
    for wing in [LINK,LEFT,RIGHT]:
        gables(wood,trim,wing,rng)
        tiles(roof,wood,wing,rng)
    for x,y,z,w,d,h,n in CHIMNEYS:
        chimney(stone,x,y,z,w,d,h,n,rng)
    for spec in TURRETS:
        turret(stone,trim,*spec,rng)
    portal(stone,trim,rng)
    for batch in [street,stone,wood,roof,trim]:
        batch.finish(mats,collection)
