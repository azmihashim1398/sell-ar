"""Generate AR11 marker from existing drawing-based model preview and supplied presentation."""
import fitz,sys
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from io import BytesIO
src=fitz.open(sys.argv[1]);p=src[3];preview=sys.argv[2];root=Path(sys.argv[3]);a=root/'assets'
w,h=p.rect.width,p.rect.height
diagram=p.get_pixmap(matrix=fitz.Matrix(3,3),clip=fitz.Rect(.027*w,.553*h,.974*w,.932*h)).tobytes('png')
(a/'design-reference.png').write_bytes(diagram)
m=BytesIO();c=canvas.Canvas(m,pagesize=(600,475));c.setFillColor('#102d42');c.rect(0,0,600,475,stroke=0,fill=1)
c.setFillColor('#86dbce');c.setFont('Helvetica-Bold',16);c.drawString(20,446,'SELL–AR  /  AR11')
c.setFillColor('white');c.setFont('Helvetica-Bold',24);c.drawString(20,411,'INTEGRATED ENERGY MANAGEMENT')
c.drawImage(preview,18,157,564,235,preserveAspectRatio=False)
c.setFillColor('#e9f5f3');c.rect(18,18,564,128,stroke=0,fill=1)
c.drawImage(ImageReader(BytesIO(diagram)),23,28,205,108,preserveAspectRatio=True,anchor='c')
c.setFillColor('#102d42');c.setFont('Helvetica-Bold',18);c.drawString(245,116,'181 kWp  |  Solar PV')
c.setFont('Helvetica-Bold',15);c.drawString(245,89,'384 kWh  |  Battery storage')
c.drawString(245,64,'150 kWh  |  Thermal storage')
c.setFillColor('#087b6d');c.setFont('Helvetica-Bold',11);c.drawString(245,38,'TEMPORARY AR11 TRACKING TARGET')
c.showPage();c.save()
doc=fitz.open(stream=m.getvalue(),filetype='pdf');doc[0].get_pixmap(matrix=fitz.Matrix(2,2),alpha=False).save(a/'target.png')
c=canvas.Canvas(str(root/'target-print.pdf'),pagesize=(595.28,841.89));c.setFillColor('#102d42');c.setFont('Helvetica-Bold',20);c.drawString(35,785,'SELL-AR | AR11 Tracking Target')
c.setFont('Helvetica',11);c.drawString(35,761,'Integrated energy management · Print this page in colour at actual size.')
c.drawImage(str(a/'target.png'),35,310,525,415.625)
c.drawString(35,277,'Aim at the complete coloured rectangle, not just the building.')
c.drawString(35,259,'Open: https://azmihashim1398.github.io/sell-ar/ar11/ar.html')
c.drawString(35,241,'Temporary teaching marker based on the V2 model and design documents.')
c.setFont('Helvetica',9);c.drawString(35,212,'Source: SELL-AR drawing-based model; Akram presentation, PDF page 4.')
c.showPage();c.save()
