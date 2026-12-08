function cov(pts) {
  var x = 0;
  var y = 0;
  var xx = 0;
  var xy = 0;
  var yy = 0;
  for (var i = 0; i < pts.length; i++) {
    var xi = pts[i][0];
    var yi = pts[i][1];
    x += xi;
    y += yi;
    xx += xi*xi;
    xy += xi*yi;
    yy += yi*yi;
  }
  x /= pts.length;
  y /= pts.length;
  xx /= pts.length;
  xy /= pts.length;
  yy /= pts.length;
  return [xx-x*x, xy-x*y, xy-x*y, yy-y*y];
}

// 2x2 matrices have a closed eigenvector solution.
// http://www.math.harvard.edu/archive/21b_fall_04/exhibits/2dmatrices/index.html
function cov_eig(xx, xy, yy) {
  var T = xx + yy;                   // trace
  var D = xx * yy - xy * xy;         // determininant
  var Q = Math.sqrt(T * T - 4 * D);  // right side of quadratic formula
  var L1 = (T + Q) / 2;
  var L2 = (T - Q) / 2;
  var v1 = cov_norm(yy - xy - L1, xx - xy - L1);
  var v2 = cov_norm(yy - xy - L2, xx - xy - L2);
  // If the largest eigenvalue is zero, use the x-axis as vector.
  if (L1 == 0) v1 = [1, 0];
  // if the second eigenvalue is zero, use vector perpendicular to v1.
  if (L2 == 0) v2 = [v1[1], -v1[0]];
  return [[L1, L2], [v1, v2]];
}

function cov_norm(a, b) {
  var mag = Math.sqrt(a * a + b * b);
  return [a/mag, b/mag];
}

function cov_sample(dx, dy, xx, xy, yy) {
  var eig = cov_eig(xx, xy, yy);
  var eigVal = eig[0];
  var eigVecs = eig[1];
  var eigVec1 = eigVecs[0];
  var eigVec2 = eigVecs[1];
  var u = Math.sqrt(eigVal[0]) * cov_normalZeroOne();
  var v = Math.sqrt(eigVal[1]) * cov_normalZeroOne();
  var x = u * eigVec1[0] + v * eigVec2[0];
  var y = u * eigVec1[1] + v * eigVec2[1];

  return [x + dx, y + dy];
}

function cov_normalZeroOne() {
  // Standard Normal variate using Box-Muller transform.
  var u = 0, v = 0;
  while(u === 0) u = Math.random(); //Converting [0,1) to (0,1)
  while(v === 0) v = Math.random();
  return Math.sqrt( -2.0 * Math.log( u ) ) * Math.cos( 2.0 * Math.PI * v );
}

