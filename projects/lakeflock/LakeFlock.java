import com.oursland.SimpleApp;
import com.oursland.SimpleTimer;
import com.oursland.graphics2d.*;
import java.awt.*;
import java.awt.event.*;
		
public class LakeFlock	extends SimpleApp
						implements ActionListener
{
	BoidWorld m_world = new BoidWorld();
	BoidWorldView m_view = new BoidWorldView();
	SimpleTimer m_timer = new SimpleTimer(50, this);
	ControlPanel m_controlPanel = new ControlPanel();
	
    public static void main(String args[]) 
    {
		LakeFlock app = new LakeFlock();
		
		app.setVisible(true);
    }
	
	public LakeFlock()
	{
		setTitle("LakeFlock");
		setSize(500,500);
		setLocation(50,50);
		
		setLayout(new BorderLayout());
		add(m_view, "Center");
		add(m_controlPanel, "East");
		
		m_world.initBoids(m_controlPanel.getBoidCount(), m_controlPanel.getLakeSize(), m_controlPanel.getTargetArea(), m_controlPanel.getStartingArea());
		m_view.setWorld(m_world);
		
		m_controlPanel.setSimulationTimer(m_timer);
		m_controlPanel.setSimulationWorld(m_world);
		m_controlPanel.setSimulationView(m_view);
		
		m_timer.start();
	}
	
	public void setVisible( boolean bVisible )
	{
		super.setVisible(bVisible);
		if( bVisible )
			m_view.centerOnWorldPosition(0.0, 0.0);
	}
	
	public void actionPerformed(ActionEvent e)
	{
		if( e.getSource() == m_timer )
		{
			m_world.updateWorld();
			CDoublePoint p = null;
			if( m_controlPanel.m_followIndex >= 0 )
			{
				if( m_controlPanel.m_followIndex < Boid.m_boids.length )
					p = Boid.m_boids[m_controlPanel.m_followIndex].getPosition();
				else
					p = Boid.m_boids[0].getPosition();
			}
			else if( m_controlPanel.m_followIndex == -1 )
			{
				p = m_world.m_aLake.getPosition();
			}
			else
			{
				p = m_world.m_bLake.getPosition();
			}
			
			m_view.centerOnWorldPosition(p.m_x, p.m_y);
			m_view.repaint();
		}
	}
}

