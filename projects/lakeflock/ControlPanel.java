import com.oursland.*;
import java.awt.*;
import java.awt.event.*;

class ControlPanel	extends Panel
					implements ActionListener
{
	SimpleTimer m_timer = null;
	BoidWorld m_world = null;
	BoidWorldView m_view = null;
	
	TextField m_boidCount = new TextField(5);
	TextField m_randomSeed = new TextField(5);
	TextField m_viewAngle = new TextField(5);
	TextField m_copyRadius = new TextField(5);
	TextField m_centroidRadius = new TextField(5);
	TextField m_avoidanceRadius = new TextField(5);
	TextField m_copyWeight = new TextField(5);
	TextField m_centroidWeight = new TextField(5);
	TextField m_avoidanceWeight = new TextField(5);
	TextField m_homingWeight = new TextField(5);
	TextField m_randomWeight = new TextField(5);
	TextField m_simulationSpeed = new TextField(5);
	TextField m_stepSize = new TextField(5);
	TextField m_followObject = new TextField(5);
	TextField m_lakeSize = new TextField(5);
	TextField m_targetArea = new TextField(5);
	TextField m_startingArea = new TextField(5);
	
	Button m_defaults = new Button("Defaults");
	Button m_restart = new Button("Reset");
	Button m_setValues = new Button("Set Values");
	Button m_pause = new Button("Pause");

	int m_followIndex = 0;

	ControlPanel()
	{
		Panel p = null;
		setLayout(new GridLayout(19,1));
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Number of Boids"));
		p.add(m_boidCount);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Random Seed"));
		p.add(m_randomSeed);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("View Angle"));
		p.add(m_viewAngle);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Copy Radius"));
		p.add(m_copyRadius);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Centroid Radius"));
		p.add(m_centroidRadius);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Avoidance Radius"));
		p.add(m_avoidanceRadius);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Copy Weight"));
		p.add(m_copyWeight);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Centroid Weight"));
		p.add(m_centroidWeight);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Avoidance Weight"));
		p.add(m_avoidanceWeight);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Homing Weight"));
		p.add(m_homingWeight);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Random Weight"));
		p.add(m_randomWeight);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Frames/sec"));
		p.add(m_simulationSpeed);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Step Size"));
		p.add(m_stepSize);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Lake Size"));
		p.add(m_lakeSize);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Target Error Size"));
		p.add(m_targetArea);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Starting Area"));
		p.add(m_startingArea);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(new Label("Follow Object(#,A,B)"));
		p.add(m_followObject);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(m_setValues);
		p.add(m_restart);
		add(p);
		
		p = new Panel();
		p.setLayout( new FlowLayout() );
		p.add(m_pause);
		p.add(m_defaults);
		add(p);
		
		m_defaults.addActionListener(this);
		m_restart.addActionListener(this);
		m_setValues.addActionListener(this);
		m_pause.addActionListener(this);
		
		initEditFields();
	}
	
	public void setSimulationTimer( SimpleTimer timer )
	{
		m_timer = timer;
	}
	
	public void setSimulationWorld( BoidWorld world )
	{
		m_world = world;
	}
	
	public void setSimulationView( BoidWorldView view )
	{
		m_view = view;
	}
	
	public void actionPerformed(ActionEvent e)
	{
		if( e.getSource() == m_defaults)
		{
			boolean b = false;
			if( m_timer != null ) 
			{
				b = m_timer.isRunning();
				m_timer.stop();
			}
			initEditFields();
			setEditFields();
			if( m_timer != null && b ) 
			{
				m_timer.start();
			}
		}
		else if( e.getSource() == m_restart)
		{
			boolean b = false;
			if( m_timer != null ) 
			{
				b = m_timer.isRunning();
				m_timer.stop();
			}
			if( m_randomSeed.getText().compareTo("") != 0 )
			{
			}
			
			if( m_world != null )
			{
				String strCount = m_boidCount.getText();
				m_world.initBoids(getBoidCount(), getLakeSize(), getTargetArea(), getStartingArea());
			}
			if( m_timer != null && b ) 
			{
				m_timer.start();
			}
		}
		else if( e.getSource() == m_setValues)
		{
			boolean b = false;
			if( m_timer != null ) 
			{
				b = m_timer.isRunning();
				m_timer.stop();
			}
			setEditFields();
			if( m_timer != null && b ) 
			{
				m_timer.start();
			}
		}
		else if( e.getSource() == m_pause)
		{
			toggleTimer();
		}
	}
	
	private void initEditFields()
	{
		m_boidCount.setText("30");
		m_randomSeed.setText("");
		m_viewAngle.setText("270.0");
		m_copyRadius.setText("40.0");
		m_centroidRadius.setText("30.0");
		m_avoidanceRadius.setText("15.0");
		m_copyWeight.setText("0.2");
		m_centroidWeight.setText("0.4");
		m_avoidanceWeight.setText("1.0");
		m_homingWeight.setText("0.35");
		m_randomWeight.setText("0.0");
		m_simulationSpeed.setText(""+1000/30);
		m_stepSize.setText("3.0");
		m_lakeSize.setText("50.0");
		m_targetArea.setText("100.0");
		m_startingArea.setText("60.0");
		m_followObject.setText("0");
	}
	
	private void setEditFields()
	{
		// These are Boid constants
		try {
			Boid.m_viewAngle = Double.valueOf(m_viewAngle.getText()).doubleValue()*Math.PI/180.0;
		} catch( NumberFormatException e ){}
		try {
			Boid.m_copyRadius = Double.valueOf(m_copyRadius.getText()).doubleValue();
		} catch( NumberFormatException e ){}
		try {
			Boid.m_centroidRadius = Double.valueOf(m_centroidRadius.getText()).doubleValue();
		} catch( NumberFormatException e ){}
		try {
			Boid.m_avoidRadius = Double.valueOf(m_avoidanceRadius.getText()).doubleValue();
		} catch( NumberFormatException e ){}
		try {
			Boid.m_copyWeight = Double.valueOf(m_copyWeight.getText()).doubleValue();
		} catch( NumberFormatException e ){}
		try {
			Boid.m_centroidWeight = Double.valueOf(m_centroidWeight.getText()).doubleValue();
		} catch( NumberFormatException e ){}
		try {
			Boid.m_avoidWeight = Double.valueOf(m_avoidanceWeight.getText()).doubleValue();
		} catch( NumberFormatException e ){}
		try {
			Boid.m_homeWeight = Double.valueOf(m_homingWeight.getText()).doubleValue();
		} catch( NumberFormatException e ){}
		try {
			Boid.m_randomWeight = Double.valueOf(m_randomWeight.getText()).doubleValue();
		} catch( NumberFormatException e ){}
		try {
			Boid.m_dt = Double.valueOf(m_stepSize.getText()).doubleValue();
		} catch( NumberFormatException e ){}
		
		// These are other values
		try {
			double speed = Double.valueOf(m_simulationSpeed.getText()).doubleValue();
			int timeDelay = (int)(1000/speed);
			if( m_timer != null )
			{
				m_timer.setDelay(timeDelay);
			}
		} catch( NumberFormatException e ){}
		
		String follow = m_followObject.getText();
		try 
		{
			m_followIndex = Double.valueOf(follow).intValue();
		} 
		catch( NumberFormatException e )
		{
			if( follow.equalsIgnoreCase("a") )
			{
				m_followIndex = -1;
			}
			else
			{
				m_followIndex = -2;
			}
		}
		
	}
	
	private void toggleTimer()
	{
		if( m_timer != null )
		{
			if( m_timer.isRunning() )
			{
				m_timer.stop();
			}
			else
			{
				m_timer.start();
			}
		}
	}
	
	public int getBoidCount()
	{
		int boidCount = 30;
		try
		{
			boidCount = Integer.valueOf(m_boidCount.getText()).intValue();
		}
		catch( NumberFormatException e )
		{
		}
		return boidCount;
	}
	
	public int getLakeSize()
	{
		int lakeSize = 100;
		try
		{
			lakeSize = Double.valueOf(m_lakeSize.getText()).intValue();
		}
		catch( NumberFormatException e )
		{
		}
		return lakeSize;
	}
	
	public double getTargetArea()
	{
		double targetArea = 150;
		try
		{
			targetArea = Double.valueOf(m_targetArea.getText()).doubleValue();
		}
		catch( NumberFormatException e )
		{
		}
		return targetArea;
	}
	
	public double getStartingArea()
	{
		double startingArea = 10;
		try
		{
			startingArea = Double.valueOf(m_startingArea.getText()).doubleValue();
		}
		catch( NumberFormatException e )
		{
		}
		return startingArea;
	}
}
