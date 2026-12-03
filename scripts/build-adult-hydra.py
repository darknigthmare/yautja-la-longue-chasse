"""Build the adult rig texture from its two production masters. Requires Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
CELL = (600, 400)
# Hand-registered outlines on the 600 × 400 V212 reference plane. The chest
# overlaps the ends of the necks, so rotating a neck never exposes a cut edge.
OUTLINES = {
    'morsure': [
        (301,312),(262,299),(227,281),(188,269),(153,259),(129,247),(107,235),
        (96,230),(98,242),(92,232),(85,219),(83,233),(79,213),(75,208),
        (74,204),(73,214),(68,202),(66,215),(64,204),(69,219),(62,200),(58,175),
        (55,193),(50,176),(48,155),(44,172),(41,160),(42,139),(35,150),(37,132),
        (31,140),(35,122),(28,132),(32,115),(43,98),(34,106),(44,88),(51,79),
        (45,81),(54,72),(71,58),(50,66),(60,56),(77,48),(62,49),(78,40),
        (94,35),(71,29),(89,30),(78,23),(96,26),(114,32),(103,22),(119,27),
        (138,42),(131,31),(143,37),(159,54),(168,61),(174,70),(194,78),(202,87),
        (207,97),(204,110),(200,119),(200,111),(190,121),(192,111),(185,118),
        (188,106),(180,115),(183,104),(174,110),(176,100),(167,105),(168,98),
        (173,111),(172,115),(165,118),(162,124),(160,132),(162,138),(164,134),(164,142),(168,138),(168,147),(171,147),
        (168,157),(175,154),(173,164),(182,157),(178,169),(185,164),(179,177),
        (184,173),(177,184),(166,192),(155,190),(138,176),(119,161),(99,150),
        (101,153),(105,166),(118,177),(145,185),(171,194),(195,199),(217,202),(236,204),
        (265,240),(287,271),(312,300)],
    'feinte': [
        (303,303),(277,278),(249,251),(231,229),(225,209),(225,193),(232,181),
        (248,163),(240,166),(254,153),(276,142),(288,130),(294,120),(292,116),
        (271,120),(247,129),(236,134),(228,131),(225,121),(228,110),(241,97),
        (247,87),(251,72),(258,62),(261,51),(265,45),(265,55),(275,41),
        (285,33),(278,46),(294,30),(309,15),(303,28),(320,16),(328,13),(317,24),
        (337,17),(354,17),(343,25),(360,24),(371,30),(358,30),(372,40),(378,51),
        (368,45),(380,61),(384,73),(374,65),(383,82),(385,96),(377,85),
        (381,101),(379,119),(372,140),(358,160),(345,176),(331,187),(324,205),
        (325,229),(333,255),(326,281),(317,299)],
    'bile': [
        (308,312),(320,278),(334,252),(357,230),(388,210),(417,194),(439,184),
        (450,177),(445,171),(437,167),(429,158),(423,145),(419,139),(416,137),
        (415,162),(412,166),(409,163),(411,139),(407,136),(405,125),(405,115),
        (411,106),(424,95),(430,83),(439,72),(448,66),(455,54),(470,39),(467,49),
        (482,37),(493,30),(484,40),(503,25),(512,21),(506,31),(523,24),
        (534,25),(524,31),(542,35),(549,40),(536,38),(549,49),(558,59),
        (547,54),(561,68),(568,81),(556,72),(565,90),(570,106),(561,95),
        (566,113),(565,132),(560,121),(561,144),(553,162),(551,172),(546,186),
        (539,197),(536,216),(530,225),(532,202),(519,209),(496,225),(471,241),
        (448,252),(428,266),(405,288),(391,314),(357,330),(328,325)],

}

def master_cut(source, outline):
    sx, sy = source.width / CELL[0], source.height / CELL[1]
    mask = Image.new('L', source.size)
    ImageDraw.Draw(mask).polygon([(round(x*sx), round(y*sy)) for x,y in outline], fill=255)
    cut = source.copy()
    cut.putalpha(mask.filter(ImageFilter.GaussianBlur(.9)))
    return cut.resize(CELL, Image.Resampling.LANCZOS)


def body_layers(base):
    from PIL import ImageChops, ImageEnhance
    # Match the low illumination of the game master. The original alpha is
    # preserved, including the mud and fine translucent margins of the flippers.
    a = base.getchannel('A')
    base = ImageEnhance.Brightness(base.convert('RGB')).enhance(.78).convert('RGBA')
    base.putalpha(a)
    body = Image.new('RGBA', CELL)
    body.alpha_composite(base.resize((555,256),Image.Resampling.LANCZOS),(36,145))
    tail_mask = Image.new('L',CELL)
    # Split along the back of the right arm to articulate the caudal sweep.
    ImageDraw.Draw(tail_mask).polygon([(407,227),(600,203),(600,304),
        (579,327),(568,334),(551,339),(532,342),(512,343),(493,345),
        (477,345),(460,344),(449,343),(441,336),(432,330),
        (427,313),(421,303),(416,289),(409,280),(406,260)],fill=255)
    tail = body.copy(); tail.putalpha(ImageChops.multiply(body.getchannel('A'),tail_mask))
    # The tail root extends under the foreleg. Keep this overlap on both
    # plates so the trunk occludes its moving attachment naturally.
    hide_tail = tail_mask.copy()
    ImageDraw.Draw(hide_tail).polygon([(0,0),(405,0),(409,253),(420,264),
        (433,277),(446,294),(450,307),(457,325),(466,341),(480,353),
        (500,400),(0,400)],fill=0)
    torso = body.copy(); torso.putalpha(ImageChops.subtract(body.getchannel('A'),hide_tail))
    # Expose original shoulder ridges below the neck insertion line; this patch
    # comes from the same registered torso and also covers the joints in motion.
    chest_mask = Image.new('L',CELL)
    ImageDraw.Draw(chest_mask).polygon([(0,286),(115,271),(156,256),(176,246),
        (193,247),(221,266),(241,278),(271,294),(291,301),(314,291),
        (344,266),(365,251),(387,245),(407,251),(442,271),(505,289),
        (600,298),(600,400),(0,400)],fill=255)
    chest = torso.copy(); chest.putalpha(ImageChops.multiply(torso.getchannel('A'),chest_mask.filter(ImageFilter.GaussianBlur(3))))
    return torso,tail,chest


def assemble(master, body, output):
    necks = {key: master_cut(master, mask) for key,mask in OUTLINES.items()}
    torso, tail, chest = body_layers(body)
    parts = [tail,torso,necks['feinte'],necks['morsure'],necks['bile'],chest]
    atlas = Image.new('RGBA',(CELL[0]*3,CELL[1]*2))
    for i,part in enumerate(parts):
        atlas.alpha_composite(part,((i%3)*CELL[0],(i//3)*CELL[1]))
    atlas.save(output, 'WEBP', quality=94, method=6, exact=True)

if __name__ == '__main__':
    master = Image.open(ROOT/'art-source/v212/hydre/matriarche.png').convert('RGBA')
    body = Image.open(ROOT/'art-source/v213/hydre/corps.png').convert('RGBA')
    assemble(master,body,ROOT/'public/game/bosses/v213/hydre-adulte.webp')
