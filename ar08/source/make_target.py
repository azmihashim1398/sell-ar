"""Create printable marker using brochure source artwork. Run with python make_target.py brochure.pdf ar08"""
import fitz,sys
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from io import BytesIO
src=fitz.open(sys.argv[1]);r=Path(sys.argv[2]);a=r/'assets'
def crop(p,rect,scale=3):
 return p.get_pixmap(matrix=fitz.Matrix(scale,scale),clip=fitz.Rect(*rect)).tobytes('png')
# bottom render on page 1, exclude QR and legend
building=crop(src[0],(0,609,510,842),3)
# thermal tank/design schematic source page 2
diagram=crop(src[1],(342,48,592,338),3)
(a/'design-reference.png').write_bytes(diagram)
# marker PDF 600x475 points; asymmetric typography plus actual graphic features.
m=BytesIO();c=canvas.Canvas(m,pagesize=(600,475));c.setFillColor('#102d42');c.rect(0,0,600,475,fill=1,stroke=0)
c.setFillColor('#8de2d3');c.setFont('Helvetica-Bold',16);c.drawString(20,447,'SELL–AR  /  AR08')
c.setFillColor('#FFFFFF');c.setFont('Helvetica-Bold',24);c.drawString(20,414,'THERMAL ENERGY STORAGE')
c.drawImage(ImageReader(BytesIO(building)),18,162,564,240,preserveAspectRatio=False)
c.setFillColor('#E9F5F3');c.rect(18,16,564,135,fill=1,stroke=0)
c.drawImage(ImageReader(BytesIO(diagram)),22,20,122,127,preserveAspectRatio=True,anchor='c')
c.setFillColor('#102d42');c.setFont('Helvetica-Bold',16);c.drawString(161,119,'4 chilled-water tanks')
c.setFont('Helvetica',13);c.drawString(161,95,'UniKL BMI · Level 2 design concept')
c.drawString(161,74,'Cold lower layer · warmer upper layer')
c.setFillColor('#087b6d');c.setFont('Helvetica-Bold',14);c.drawString(161,44,'TEMPORARY IMAGE TRACKING TARGET')
c.showPage();c.save()
p=fitz.open(stream=m.getvalue(),filetype='pdf')[0];p.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False).save(a/'target.png')
c=canvas.Canvas(str(r/'target-print.pdf'),pagesize=(595.28,841.89));c.setFillColor('#102d42');c.setFont('Helvetica-Bold',20);c.drawString(35,785,'SELL-AR | AR08 Tracking Target')
c.setFont('Helvetica',11);c.drawString(35,761,'Thermal energy storage · Print this page in colour at actual size.')
c.drawImage(str(a/'target.png'),35,310,525,415.625)
c.setFont('Helvetica',11);c.drawString(35,277,'Aim at the entire coloured rectangle; avoid glare and folds.')
c.drawString(35,259,'Open: https://azmihashim1398.github.io/sell-ar/ar08/ar.html')
c.drawString(35,241,'Temporary target from UniKL design brochure; not a tank location marker.')
c.setFont('Helvetica',9);c.drawString(35,212,'Source: The 1st NET ZERO+ BUILDING.pdf, pages 1–2.')
c.showPage();c.save()
