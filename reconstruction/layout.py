"""Reference-space architectural proportions shared by every render pass."""
from dataclasses import dataclass
from math import pi, sin

@dataclass(frozen=True)
class Wing:
    name: str
    x: float
    y: float
    w: float
    d: float
    eave: float
    rise: float
    fall: float
    verge: float

    @property
    def center(self):
        return self.x + self.w/2

    def roof(self, side, longitudinal, slope):
        overhang = self.verge
        start = self.y - overhang
        length = self.d + 2*overhang
        along = (longitudinal-start)/length
        x = self.center + side * ((self.w/2+overhang)*slope + .08*slope**6)
        z = (self.eave + self.rise*(1-slope) + .27*sin(pi*slope)
             - .09*slope**7 - self.fall*along*(.31+.69*(1-slope)))
        return (x, longitudinal, z)


LEFT = Wing("Timber shop", -5.03, -1.42, 4.11, 3.83, 4.68, 4.01, 1.51, .29)
RIGHT = Wing("Stone wing", .31, -.56, 4.32, 4.37, 5.86, 4.32, 1.93, .27)
LINK = Wing("Recessed connector", -1.04, .26, 1.57, 2.84, 4.25, 2.12, .62, .18)
BASE = (-5.54, -3.08, 10.77, 7.29)
ENTRY = (2.24, -.99, .95, 2.53, 2.25, 1.85)
TURRETS = [(.24,-1.34, .51, .49, 5.93),(3.94,-1.29, .70, .69, 6.37)]
CHIMNEYS = [(-1.62,1.23,5.90,.57,.65,2.08,3),(3.27,2.24,6.82,.64,.65,1.65,2)]


def roof_shell(mesh, wing, mat):
    span = [wing.y-wing.verge, wing.y+wing.d+wing.verge]
    for side in (-1, 1):
        steps = [i/12 for i in range(13)]
        grid = [wing.roof(side, y, t) for y in span for t in steps]
        n = len(steps)
        for i in range(n-1):
            mesh.prism([grid[i],grid[i+1],grid[n+i+1],grid[n+i]], (0,0,-.17), mat)


def gable_profile(wing, y):
    side = [wing.roof(-1,y,1-i/12) for i in range(13)]
    return side + [wing.roof(1,y,i/12) for i in range(1,13)]


def massing(mesh):
    x,y,w,d=BASE
    mesh.block(x,y,.04,w,d,.38,"paver1",bevel=.075)
    for wing, finish in [(LEFT,"plank0"),(LINK,"plank0"),(RIGHT,"ashlar1")]:
        mesh.block(wing.x,wing.y,.42,wing.w,wing.d,wing.eave-.37,finish)
        for y in [wing.y,wing.y+wing.d-.22]:
            mesh.prism(gable_profile(wing,y),(0,.22,-.06),finish)
        roof_shell(mesh,wing,"slate1")
        if wing is not LINK:
            peak=wing.roof(-1,wing.y-wing.verge,0)
            mesh.profile(peak,[(.03,.22),(.17,.18),(.33,.09),(.60,.065),(.74,.018)],"edge",sides=8)
    for x,y,w,d,h in TURRETS:
        mesh.block(x,y,.42,w,d,h-.42,"ashlar2")
        mesh.profile((x+w/2,y+d/2,h),[(0,w*.58),(.64,.13),(.88,.02)],"edge",sides=4)
    for x,y,z,w,d,h,_ in CHIMNEYS:
        mesh.block(x,y,z,w,d,h,"ashlar2")
        mesh.block(x-.06,y-.06,z+h-.03,w+.12,d+.12,.16,"cap")
    x,y,z,w,spring,rise=ENTRY
    mesh.block(x-w/2-.16,y,.43,w+.32,.42,spring+rise+.12,"edge")
    for step in range(4):
        sy=y-(4-step)*.24
        mesh.block(x-w/2-.23,sy,.43,w+.46,.41,(step+1)*.13,"cap")
