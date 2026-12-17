# Composes /tmp/shots/role-*.png into one presentation image (needs Pillow). Output: ../../julie-dashboards.png
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
def font(names, size):
    for n in names:
        for base in ['/usr/share/fonts/truetype/dejavu/','/usr/share/fonts/truetype/liberation/','/usr/share/fonts/truetype/']:
            if os.path.exists(base+n): return ImageFont.truetype(base+n, size)
    return ImageFont.load_default()
serif=lambda s: font(['DejaVuSerif.ttf','LiberationSerif-Regular.ttf'],s); sans=lambda s: font(['DejaVuSans.ttf','LiberationSans-Regular.ttf'],s)
tiles=[('Student','Level, streak, next lesson and progress','/tmp/shots/stu-dashboard.png',(142,166,255)),
       ('Teacher','Courses, lessons, quizzes and enrolments','/tmp/shots/role-teacher.png',(183,156,240)),
       ('Admin','Users, access grants, audit trail and analytics','/tmp/shots/role-admin.png',(240,138,147)),
       ('Developer','API keys, usage and the public API','/tmp/shots/role-developer.png',(63,203,149))]
TW=940; TH=int(TW*800/1280); PAD=56; CAP=78; HEAD=170; GAP=48
W=PAD*2+TW*2+GAP; H=HEAD+2*(CAP+TH)+GAP+PAD
img=Image.new('RGB',(W,H),(11,16,40)); ImageDraw.Draw(img).ellipse((-300,-420,900,520),fill=(46,48,86)); img=img.filter(ImageFilter.GaussianBlur(160)); d=ImageDraw.Draw(img)
mark=Image.open(ROOT+'/public/icon-192.png').convert('RGBA').resize((64,64)); img.paste(mark,(PAD,52),mark)
d.text((PAD+84,48),'Julie',font=serif(46),fill=(244,239,226)); d.text((PAD+86,108),'One platform, four dashboards',font=sans(22),fill=(185,189,211))
d.line((PAD,HEAD-8,W-PAD,HEAD-8),fill=(88,76,48),width=1)
for i,(name,desc,path,col) in enumerate(tiles):
    r,c=divmod(i,2); x=PAD+c*(TW+GAP); y=HEAD+r*(CAP+TH+GAP)
    d.ellipse((x,y+14,x+16,y+30),fill=col); d.text((x+30,y+4),name,font=serif(30),fill=(244,239,226)); d.text((x+30,y+44),desc,font=sans(18),fill=(150,155,182))
    shot=Image.open(path).convert('RGB').resize((TW,TH),Image.LANCZOS); ty=y+CAP
    sh=Image.new('RGBA',(TW+120,TH+120),(0,0,0,0)); ImageDraw.Draw(sh).rounded_rectangle((60,70,60+TW,70+TH),22,fill=(0,0,0,150)); sh=sh.filter(ImageFilter.GaussianBlur(26)); img.paste(sh,(x-60,ty-60),sh)
    mask=Image.new('L',(TW,TH),0); ImageDraw.Draw(mask).rounded_rectangle((0,0,TW-1,TH-1),18,fill=255)
    img.paste(shot,(x,ty),mask); ImageDraw.Draw(img).rounded_rectangle((x,ty,x+TW-1,ty+TH-1),18,outline=(168,134,64),width=2)
out=os.path.abspath(os.path.join(ROOT,'..','julie-dashboards.png')); img.save(out,optimize=True); print(out,img.size)
