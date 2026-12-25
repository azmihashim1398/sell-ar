"""Create printable target from supplied brochure pages 1–2."""
import fitz,sys
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from io import BytesIO
doc=fitz.open(sys.argv[1]);r=Path(sys.argv[2]);a=r/'assets'
def crop(page,rect,scale=3):
 return doc[page].get_pixmap(matrix=fitz.Matrix(scale,scale),clip=fitz.Rect(*rect),alpha=False).tobytes('png')
building=crop(0,(0,609,510,842));diagram=crop(1,(8,596,195,691),5)
(a/'design-reference.png').write_bytes(crop(1,(0,539,268,776),3))
m=BytesIO();c=canvas.Canvas(m,pagesize=(600,475));c.setFillColor('#102d42');c.rect(0,0,600,475,fill=1,stroke=0)
c.setFillColor('#8DE2D3');c.setFont('Helvetica-Bold',16);c.drawString(18,447,'SELL–AR / AR10')
c.setFillColor('#FFFFFF');c.setFont('Helvetica-Bold',24);c.drawString(18,413,'RAINWATER HARVESTING')
c.drawImage(ImageReader(BytesIO(building)),18,173,564,226,preserveAspectRatio=False)
c.setFillColor('#E6F4F7');c.rect(18,16,564,145,fill=1,stroke=0)
c.drawImage(ImageReader(BytesIO(diagram)),25,52,252,103,preserveAspectRatio=True,anchor='c')
c.setFillColor('#102D42');c.setFont('Helvetica-Bold',16);c.drawString(295,130,'PV canopy to one tank')
c.setFont('Helvetica',13);c.drawString(295,105,'Irrigation and toilet flushing')
c.drawString(295,85,'First flush and overflow')
c.setFillColor('#087B6D');c.setFont('Helvetica-Bold',13);c.drawString(26,28,'TEMPORARY TRACKING TARGET  •  UNIKL BMI')
c.showPage();c.save()
p=fitz.open(stream=m.getvalue(),filetype='pdf')[0];p.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False).save(a/'target.png')
c=canvas.Canvas(str(r/'target-print.pdf'),pagesize=(595.28,841.89));c.setFillColor('#102d42');c.setFont('Helvetica-Bold',20);c.drawString(35,784,'SELL-AR | AR10 Tracking Target')
c.setFont('Helvetica',11);c.drawString(35,760,'Rainwater harvesting · Print in colour on A4 at actual size.')
c.drawImage(str(a/'target.png'),35,310,525,415.625)
c.setFont('Helvetica',11);c.drawString(35,278,'Aim at the complete coloured rectangle; avoid glare and folds.')
c.drawString(35,260,'Open: https://azmihashim1398.github.io/sell-ar/ar10/ar.html')
c.drawString(35,242,'Temporary printed marker. Not an installed tank location marker.')
c.setFont('Helvetica',9);c.drawString(35,213,'Source: The 1st NET ZERO+ BUILDING.pdf, pp. 1–2 (supplied UniKL brochure).')
c.showPage();c.save()
