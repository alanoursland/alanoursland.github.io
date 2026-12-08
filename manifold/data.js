function addSpiralData() {
    for (var t = 0; t < 1.0; t += 0.005) {
        var radius = 0.45*t;
        var angle = 2 * 2*Math.PI * t
        var x = radius*Math.cos(angle) + 0.5;
        var y = radius*Math.sin(angle) + 0.5;
        addDataPoints(x, y);
    }
}
                
