"""Generate AR09 marker from the provided Akram presentation page 4."""
import fitz,sys
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from io import BytesIO
p=fitz.open(sys.argv[1])[3]; root=Path(sys.argv[2]);a=root/'assets'
# Coordinates normalized to page geometry from the source render.
def crop(x0,y0,x1,y1):
 w,h=p.rect.width,p.rect.height
 return p.get_pixmap(matrix=fitz.Matrix(3,3),clip=fitz.Rect(x0*w,y0*h,x1*w,y1*h)).tobytes('png')
diagram=crop(.027,.553,.974,.932)
photo=crop(.036,.159,.254,.259)
(a/'design-reference.png').write_bytes(diagram)
# High-contrast asymmetric marker with source photo and diagram.
m=BytesIO();c=canvas.Canvas(m,pagesize=(600,475))
c.setFillColor('#102d42');c.rect(0,0,600,475,stroke=0,fill=1)
c.setFillColor('#86dbce');c.setFont('Helvetica-Bold',16);c.drawString(20,446,'SELL–AR  /  AR09')
c.setFillColor('#ffffff');c.setFont('Helvetica-Bold',24);c.drawString(20,411,'BATTERY ENERGY STORAGE')
c.setFillColor('#e9f5f3');c.rect(18,18,564,373,stroke=0,fill=1)
c.drawImage(ImageReader(BytesIO(photo)),28,245,246,137,preserveAspectRatio=False)
c.setFillColor('#102d42');c.setFont('Helvetica-Bold',18);c.drawString(294,354,'384 kWh')
c.setFont('Helvetica',13);c.drawString(294,334,'Electrical storage')
c.drawString(294,313,'Documented design figure')
# Distinctive battery shape and colored cells, not an equipment image.
for i in range(4):
 c.setFillColor(['#0f766e','#0e7490','#28536b','#d69d3d'][i]);c.roundRect(294+i*58,255,49,38,4,stroke=0,fill=1)
 c.setFillColor('#102d42');c.rect(312+i*58,293,12,4,fill=1,stroke=0)
c.drawImage(ImageReader(BytesIO(diagram)),30,44,540,190,preserveAspectRatio=True,anchor='c')
c.setFillColor('#102d42');c.setFont('Helvetica-Bold',11);c.drawString(30,28,'TEMPORARY TRACKING TARGET  •  UNIKL BMI SUSTAINABLE ENERGY LIVING LAB')
c.showPage();c.save()
d=fitz.open(stream=m.getvalue(),filetype='pdf');d[0].get_pixmap(matrix=fitz.Matrix(2,2),alpha=False).save(a/'target.png')
c=canvas.Canvas(str(root/'target-print.pdf'),pagesize=(595.28,841.89))
c.setFillColor('#102d42');c.setFont('Helvetica-Bold',20);c.drawString(35,785,'SELL-AR | AR09 Tracking Target')
c.setFont('Helvetica',11);c.drawString(35,761,'Battery energy storage · Print this page in colour at actual size.')
c.drawImage(str(a/'target.png'),35,310,525,415.625)
c.drawString(35,277,'Aim at the entire coloured rectangle, not just the photograph.')
c.drawString(35,259,'Open: https://azmihashim1398.github.io/sell-ar/ar09/ar.html')
c.drawString(35,241,'Temporary teaching marker; not an installed battery-location marker.')
c.setFont('Helvetica',9);c.drawString(35,212,'Source: UniKL Net Zero Energy Building presentation, Akram, PDF page 4.')
c.showPage();c.save()
