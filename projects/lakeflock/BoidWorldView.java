import java.awt.*;
import java.awt.event.*;
import com.oursland.graphics2d.*;

class BoidWorldView extends Canvas
					implements IViewport,
								ComponentListener
{
	BoidWorld m_world = null;
	Point m_viewOrigin = new Point(0,0);
	CDoublePoint m_worldPos = new CDoublePoint(0.0, 0.0);
	Image m_buffer = createImage(0, 0);
	
	public BoidWorldView()
	{
		super();
		addComponentListener(this);
	}
	
	public void setWorldPosition( double x, double y )
	{
		m_worldPos.m_x = x;
		m_worldPos.m_y = y;
	}
	
	public void centerOnWorldPosition( double x, double y )
	{
		CDoubleVector worldSize = getSizeWC();
		m_worldPos.m_x = x-worldSize.m_x/2;
		m_worldPos.m_y = y-worldSize.m_y/2;
	}
								  
	public void setWorld( BoidWorld world )
	{
		m_world = world;
	}
								   
	public void update( Graphics g )
	{
		Graphics ig = m_buffer.getGraphics();
		super.update(ig);
		if( m_world != null )
		{
			m_world.draw(ig, this);
		}
		
		g.drawImage(m_buffer, 0, 0, Color.white, null);
		
/*		
		super.update(g);
		if( m_world != null )
		{
			m_world.draw(g, this);
		}
*/		
	}

	public Point getPosVC()
	{
		return new Point(m_viewOrigin);
	}
		
	public Dimension getSizeVC()
	{
		return getSize();
	}
    
	public CDoublePoint getPosWC()
	{
		return new CDoublePoint(m_worldPos);
	}
		
	public CDoubleVector getSizeWC()
	{
		Dimension d = getSize();
		return new CDoubleVector(d.width, d.height);
	}
	
	public Point worldToView( CDoublePoint p )
	{
		Point vo = getPosVC();
		CDoublePoint wo = getPosWC();
		Dimension sd = getSizeVC();
		CDoubleVector wd = getSizeWC();
		Point rc = new Point( (int)((p.m_x-wo.m_x)*(sd.width/wd.m_x)+vo.x), (int)((p.m_y-wo.m_y)*(sd.height/wd.m_y)+vo.y) );
		return rc;
	}

	public Dimension worldToView( CDoubleVector v )
	{
		Dimension sd = getSizeVC();
		CDoubleVector wd = getSizeWC();
		Dimension rc = new Dimension( (int)(v.m_x*sd.width/wd.m_x), (int)(v.m_y*sd.height/wd.m_y) );
		return rc;
	}
	
	public CDoublePoint viewToWorld( Point p )
	{
		Point vo = getPosVC();
		CDoublePoint wo = getPosWC();
		Dimension sd = getSizeVC();
		CDoubleVector wd = getSizeWC();
		CDoublePoint rc = new CDoublePoint( (p.x-vo.x)/(sd.width/wd.m_x)+wo.m_x, (p.y-vo.y)/(sd.height/wd.m_y)+wo.m_y );
		return rc;
	}
	
	public CDoubleVector viewToWorld( Dimension v )
	{
		Dimension sd = getSizeVC();
		CDoubleVector wd = getSizeWC();
		CDoubleVector rc = new CDoubleVector( v.width*wd.m_x/sd.width, v.height*wd.m_y/sd.height );
		return rc;
	}
	
	public void componentHidden(ComponentEvent e)
	{
	}
	
	public void componentMoved(ComponentEvent e)
	{
	}
	
	public void componentResized(ComponentEvent e)
	{
		Dimension s = getSize();
		m_buffer = createImage(s.width, s.height);
	}
	
	public void componentShown(ComponentEvent e)
	{
	}
	
}
