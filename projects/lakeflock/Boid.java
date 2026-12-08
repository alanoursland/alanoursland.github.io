import java.util.Random;
import com.oursland.graphics2d.*;
import java.awt.*;

class Boid
{
	public static Random m_rand = new Random();;			
		// The boid random number generator
	public static Boid[] m_boids = null;
		// all of the boids in existence
	
	public static final int m_tailLen = 10;
		// The length of the tail to draw the boid
	public static double m_viewAngle = 270.0*Math.PI/180.0;	
		// The view angle used to navigate with respect to other boids
	public static double m_minV = 0.5;			
		// ? - The minimum velcoity - ?
	public static double m_copyRadius = 70.0;
		// The radius to use for the copy velocity rule
	public static double m_centroidRadius = 60.0;
		// The radius to use for the centroid rule
	public static double m_avoidRadius = 15.0;
		// The radius to use for the avoid rule
	public static double m_copyWeight = 0.2;
		// The weight to use for the copy velocity rule
	public static double m_centroidWeight = 0.4;
		// The weight to use for the centroid rule
	public static double m_avoidWeight = 1.0;
		// The weight to use for the avoid rule
	public static double m_homeWeight = 0.35;
		// The weight to use for the homing vector
	public static double m_randomWeight = 0.0;
		// The weight to use for the random vector
	public static double m_dt = 3.0;
		// size of a time-step
	private static double m_ddt = 0.95;
		// momentum

	private CDoublePoint m_pos = new CDoublePoint();	    
		// The position of the boid
	private CDoubleVector m_vel = new CDoubleVector();	    
		// The velocity of the boid
	private CDoubleVector m_newVel = new CDoubleVector();	
		// The new calculated velocity. It is stored until the next time cycle.
	private CDoublePoint m_target = new CDoublePoint();		
		// The target the boid uses for homing
	private Color m_color = Color.black;
	
	public Boid( double xPos, double yPos, double xVel, double yVel, double xTarget, double yTarget )
	{
		m_pos.m_x = xPos;
		m_pos.m_y = yPos;
		m_vel.m_x = xVel;
		m_vel.m_y = yVel;
		m_target.m_x = xTarget;
		m_target.m_y = yTarget;
		m_newVel = new CDoubleVector(m_vel);
	}
	
	public CDoublePoint getPosition()
	{
		return new CDoublePoint(m_pos);
	}
	
	public void computeNewHeading( int self ) 
	{
		int numcent = 0;
		CDoubleVector a = new CDoubleVector();	
			// vector component of the centroid rule
		CDoubleVector b = new CDoubleVector();	
			// vector component of the copy rule
		CDoubleVector c = new CDoubleVector();	
			// vector component of the avoidance rule
		CDoubleVector d = m_pos.vectorTo(m_target);	
		d.normalize();
			// vector component of the homing rule
		CDoubleVector t = new CDoubleVector();	
			// total of all vector components
		double cosangle, costemp;
		double maxRadius;
		double ss;
		
		maxRadius = Math.max( m_centroidRadius, m_avoidRadius);
		maxRadius = Math.max( m_copyRadius, maxRadius );
		maxRadius = Math.max( m_avoidRadius, maxRadius );
		cosangle = Math.cos( m_viewAngle / 2);
		
		// for each boid, follow the rules
		for( int i = 0; i < m_boids.length; i++ ) 
		{
			// ignore ourselves
			if( m_boids[i] == this ) 
				continue;		 
			
			// find the distance to the boid
			CDoubleVector toBoid = m_pos.vectorTo(m_boids[i].m_pos);
			double distance = toBoid.getDistance();
            
			// If this boid is outside our influencing circle, ignore it
			if( distance > maxRadius )
				continue;
		
			// Find the angle to the boid. 
			// Take the dot product our our normalized velocity vector and the
			// normalized vector to the boid. This result is equal to the 
			// cosine of the angle between the two vectors
			costemp = m_vel.dot(toBoid) /( m_vel.getDistance() * distance);
			
			// If the angle is outside of our view angle, ignore the boid
			if( costemp < cosangle ) 
				continue;
		
			// If the distance is within our centroid radius and outside the 
			// avoid radius, do the centroid rule
			if( ( distance <= m_centroidRadius ) && 
			    ( distance > m_avoidRadius ) ) 
			{
				a.addVector(toBoid);
				numcent++;
			}
			
			// If the distance is within our copy radius and outside the avoid 
			// radius, do the copy rule
			if( ( distance <= m_copyRadius ) &&( distance > m_avoidRadius ) ) 
			{
				b.addVector(m_boids[i].m_vel);
			}
			
			// If the distance is within the avoid radius, move away from the 
			// boid
			if( distance <= m_avoidRadius ) 
			{
				CDoubleVector fromBoid = new CDoubleVector(toBoid);
				fromBoid.scale(-1.0/distance);	// normalize away from boid
				c.addVector(fromBoid);
			}		
		}
		
		// If there are less than two boid that we are centering on, then 
		// ignore the centering rule 
		if( numcent < 2) 
			a.scale(0.0);
		
		// Normalize all of the vectors
		if( a.getDistanceSquare() > 1.0 ) { a.normalize(); }
		if( b.getDistanceSquare() > 1.0 ) { b.normalize(); }
		if( c.getDistanceSquare() > 1.0 ) { c.normalize(); }
		if( d.getDistanceSquare() > 1.0 ) { d.normalize(); }

		// scale all of the vectors by the appropriate weights and add them to 
		// the vector
		a.scale(m_centroidWeight);   
		b.scale(m_copyWeight);
		c.scale(m_avoidWeight);
		d.scale(m_homeWeight);
		t.addVector(a);
		t.addVector(b);
		t.addVector(c);
		t.addVector(d);

		// add some random movement
		if( m_randomWeight > 0) 
		{
			t.addVector( m_randomWeight *( 2*m_rand.nextDouble() - 1), 
			              m_randomWeight *( 2*m_rand.nextDouble() - 1) );
		}

		// momentum - keeps birds from moving backwards		   
		m_newVel = new CDoubleVector(m_vel); 																				   
		m_newVel.scale(m_ddt);	// decay the current velocity sightly
		t.scale(1-m_ddt);			// only use a little bit of the total vector 
								// to change the velocity
		m_newVel.addVector(t);  // add the partial total vector to the decayed 
								// velocity
		
		
		// See if we are below the minumum threshold
		if( m_newVel.getDistanceSquare() < m_minV*m_minV )
		{
			m_newVel.normalize();
			m_newVel.scale(m_minV);
		}
	}
	
	
	public void update() 
	{
		m_vel = new CDoubleVector(m_newVel);
		m_newVel.scale(m_dt);
		m_pos.translate(m_newVel);
	}
	
	public void draw(Graphics g, IViewport view) 
	{
		double  a, t, aa;
		Color oldColor = g.getColor();
		g.setColor(m_color);
		
	// direction line
		CDoubleVector v3 = new CDoubleVector(m_vel);
		v3.normalize();
		v3.scale(-m_tailLen);

		CDoublePoint p1 = new CDoublePoint(m_pos);
		CDoublePoint p2 = new CDoublePoint(m_pos);
		p2.translate(v3);
		Point sp1 = view.worldToView(p1);
		Point sp2 = view.worldToView(p2);
		g.drawLine( sp1.x, sp1.y, sp2.x, sp2.y );
	
	// head
		t = (p1.m_x-p2.m_x)/m_tailLen;
		t = (t < -1) ? -1 : (t > 1) ? 1 : t;
		a = Math.acos (t);
		a = (p1.m_y-p2.m_y) < 0 ? -a : a;
	
	// head	(right)
		aa = a + m_viewAngle/2;
		CDoublePoint rh = new CDoublePoint(p1);
		rh.translate(Math.cos (aa) * m_tailLen / 3.0, Math.sin (aa) * m_tailLen / 3.0);
		Point srh = view.worldToView(rh);
		g.drawLine( sp1.x, sp1.y, srh.x, srh.y );
	
	// head	(left)
		aa = a - m_viewAngle/2;
		CDoublePoint lh = new CDoublePoint(p1);
		lh.translate(Math.cos (aa) * m_tailLen / 3.0, Math.sin (aa) * m_tailLen / 3.0);
		Point slh = view.worldToView(lh);
		g.drawLine( sp1.x, sp1.y, slh.x, slh.y );

		g.setColor(oldColor);
	}
	
	public static double getMinimumVelocity()
	{
		return m_minV;
	}
	
	public void setColor( Color c )
	{
		m_color = c;
	}
}
