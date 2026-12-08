import com.oursland.graphics2d.*;
import java.awt.*;
import java.awt.event.*;
import java.util.Random;

public class BoidWorld
{
	static Random m_rand = new Random();
	Lake m_aLake = new Lake( 400.0, -1000.0, 100 );
	Lake m_bLake = new Lake( -400.0, -1000.0, 100 );
	CDoublePoint m_startPoint = new CDoublePoint(0.0, 0.0);

	public void initBoids( int count, double lakeSize, double targetArea, double startArea  )
	{
		m_aLake = new Lake( 400.0, -1000.0, lakeSize );
		m_bLake = new Lake( -400.0, -1000.0, lakeSize );
		Boid.m_boids = new Boid[count];
		for( int i = 0; i < Boid.m_boids.length; i++ )
		{
			double xp = (2*m_rand.nextDouble()-1)*startArea + m_startPoint.m_x;
			double yp = (2*m_rand.nextDouble()-1)*startArea + m_startPoint.m_y;
			double xv = 0.0;
			double yv = -Boid.getMinimumVelocity();
			double xt = 0.0;
			double yt = 0.0;
			Color c = null;
			if( m_rand.nextDouble() < 0.5 )
			{
				// go to lake A
				xt = (2*m_rand.nextDouble()-1)*targetArea + m_aLake.getXPos();
				yt = (2*m_rand.nextDouble()-1)*targetArea + m_aLake.getYPos();
				c = Color.red;
			}
			else
			{
			   // go to lake B
				xt = (2*m_rand.nextDouble()-1)*targetArea + m_bLake.getXPos();
				yt = (2*m_rand.nextDouble()-1)*targetArea + m_bLake.getYPos();
				c = Color.green;
			}
			Boid.m_boids[i] = new Boid(xp, yp, xv, yv, xt, yt);
			Boid.m_boids[i].setColor(c);
		}
	}

	public void updateWorld()
	{
		for (int b=0; b<Boid.m_boids.length; b++)
			Boid.m_boids[b].computeNewHeading (b);

		for (int b=0; b<Boid.m_boids.length; b++)
			Boid.m_boids[b].update();	
	}
	
	public void draw(Graphics g, IViewport view) 
	{
		m_aLake.draw(g, view);
		m_bLake.draw(g, view);
		for (int b=0; b<Boid.m_boids.length; b++)
			Boid.m_boids[b].draw(g, view);
	}

}
