import com.oursland.graphics2d.*;
import java.awt.*;

public class Lake
{
	private CDoublePoint m_pos = new CDoublePoint();	    
	private double m_size;

	public Lake( double x, double y, double radius )
	{
		m_pos.m_x = x;
		m_pos.m_y = y;
		m_size = radius;
	}
	
	public CDoublePoint getPosition()
	{
		return new CDoublePoint(m_pos);
	}
	
	public double getXPos()
	{
		return m_pos.m_x;
	}
	
	public double getYPos()
	{
		return m_pos.m_y;
	}
	
	public void draw(Graphics g, IViewport view) 
	{
		Color oldColor = g.getColor();
		g.setColor(Color.blue);
		CDoubleVector size = new CDoubleVector(m_size, m_size);
		Dimension d = view.worldToView(size);
		Point p = view.worldToView(m_pos);
		g.fillArc(p.x-d.width, p.y-d.height, 2*d.width, 2*d.height, 0, 360);
		g.setColor(oldColor);
	}
}
