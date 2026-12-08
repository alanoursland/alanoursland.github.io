"use strict";


/** @constructor */
function Point(x, y) {
    this.x = x;
    this.y = y;
}
Point.prototype.assign = function(pt) {
    this.x = pt.x;
    this.y = pt.y;
};
Point.prototype.distance = function(pt) {
    return this.vectorTo(pt).length();
};
Point.prototype.vectorTo = function(pt) {
    return new Vector(pt.x - this.x, pt.y - this.y);
};
Point.prototype.translate = function(v) {
    return new Point(this.x + v.dx, this.y + v.dy);
};
Point.prototype.clone = function() {
    return new Point(this.x, this.y);
};

/** @constructor */
function Vector(dx, dy) {
    this.dx = dx;
    this.dy = dy;
}
Vector.prototype.length = function() {
    return Math.sqrt(this.dot(this));
};
Vector.prototype.scale = function(k) {
    return new Vector(this.dx * k, this.dy * k);
};
Vector.prototype.abs = function() {
    return new Vector(Math.abs(this.dx), Math.abs(this.dy));
};
Vector.prototype.rotateDegree = function(degrees) {
    var rad = 2*Math.PI/360 * degrees;
    var c = Math.cos(rad);
    var s = Math.sin(rad);
    return new Vector(
        c * this.dx - s * this.dy,
        s * this.dx + c * this.dy
    );
};
Vector.prototype.rotate90 = function() {
    return new Vector(this.dy, -this.dx);
};
Vector.prototype.rotate270 = function() {
    return new Vector(-this.dy, this.dx);
};
Vector.prototype.negative = function() {
    return new Vector(-this.dx, -this.dy);
};
Vector.prototype.dot = function(v) {
    return this.dx*v.dx + this.dy*v.dy;
}
Vector.prototype.cross = function(v) {
    return this.dx*v.dy - this.dy*v.dx;
}
Vector.prototype.normalize = function() {
    return this.scale(1.0/this.length());
}

function ptOnRay(pt1, pt2, d) {
    var l = pt1.distance(pt2);
    if (l == 0) {
        return pt1;
    }
    var delta = pt1.vectorTo(pt2).scale(d/l);
    return pt1.translate(delta);
}

function getIntersectCircleCircle(ao, ar, bo, br, isectList) {
    var error = 0.001;
    var ao_bo = ao.vectorTo(bo);
    var oDist2 = ao_bo.dot(ao_bo);
    var oDist = Math.sqrt(oDist2);
    
    if (oDist < error) {
        // circles have same origin. no intersection.
        // ignore infinite intersections
        return;
    }
    
    var rDiff = Math.abs(ar-br);
    var insideDist = oDist - rDiff;
    if (insideDist < -error) {
        // circles are concentric. no intersection.
        return;
    } else if (insideDist < error && ar < br) {
        // near and exact tangent
        isectList.push(bo.translate(ao_bo.scale(-br/oDist)));
        return;
    } else if (insideDist < error && ar > br) {
        // near and exact tangent
        isectList.push(ao.translate(ao_bo.scale(ar/oDist)));
        return;
    }
    
    var rSum = ar + br;
    var outsideDist = oDist - rSum;
    if (outsideDist > error) {
        // no intersection
        return;
    } else if (outsideDist > -error) {
        // near and exact tangent
        isectList.push(ao.translate(ao_bo.scale(ar/oDist)));
        return;
    }

    // two intersections
    // midPt is between the two intersects
    var ar2 = ar*ar;
    var br2 = br*br;
    var midDist = (ar2 - br2 + oDist2) / (2 * oDist);
    var midPt = ao.translate(ao_bo.scale(midDist/oDist));
    
    // dist from midPt to iPts
    var h2 = ar2 - midDist*midDist;
    var h = Math.sqrt(h2>0?h2:0);
    
    var m_i = ao_bo.scale(h/oDist).rotate270();
    var iPt1 = midPt.translate(m_i);
    var iPt2 = midPt.translate(m_i.negative());
    isectList.push(iPt1);
    isectList.push(iPt2);
    return;
}
function getIntersectCircleSegment(ao, ar, b1, b2, isectList) {
    var error = 0.0001;
    var startCount = isectList.length;
    var b1_b2 = b1.vectorTo(b2);
    var ao_b1 = ao.vectorTo(b1);
    var ar2 = ar*ar;
    
    var a = b1_b2.dot(b1_b2);
    var b = 2*ao_b1.dot(b1_b2);
    var c = ao_b1.dot(ao_b1) - ar2;
    
    var det = b*b - 4*a*c;
    if (det < 0) {
        var mag = Math.sqrt(-det) / (2*a);
        if (mag < error) {
            det = 0;
        }
    }
    if (det >= 0) {
        det = Math.sqrt(det);
        var t1 = (-b - det) / (2*a);
        if (t1 >= -error && t1 <= 1+error) {
            var iPt = b1.translate(b1_b2.scale(t1));
            isectList.push(iPt);
        }
        var t2 = (-b + det) / (2*a);
        if (t2 >= -error && t2 <= 1+error && Math.abs(t1-t2) > error) {
            var iPt = b1.translate(b1_b2.scale(t2));
            isectList.push(iPt);
        }
    }
}
function getIntersectCircleArc(ao, ar, bo, b1, b2, sweep_flag, isectList) {
    var br = bo.distance(b1);
    var circleIsect = [];
    getIntersectCircleCircle(ao, ar, bo, br, circleIsect);
    for(var i = 0; i < circleIsect.length; i++) {
        var iPt = circleIsect[i];
        if (isPtInArc(iPt, bo, b1, b2, sweep_flag)) {
            isectList.push(iPt);
        }
    }    
}
function getIntersectSegmentSegment(a1, a2, b1, b2, isectList) {
    var error = 0.001;
    var a1_a2 = a1.vectorTo(a2);
    var b1_b2 = b1.vectorTo(b2);
    var b1_a2 = b1.vectorTo(a1);
    
    var cross = a1_a2.cross(b1_b2);
    var t1 = a1_a2.cross(b1_a2) / cross;
    var t2 = b1_b2.cross(b1_a2) / cross;

    if (t1 > -error && t1 < 1+error && t2 > -error && t2 < 1+error) {
        var iPt = a1.translate(a1_a2.scale(t2));
        isectList.push(iPt);
    }
}
function getIntersectArcSegment(ao, a1, a2, sweep_flag, b1, b2, isectList) {
    var ar = ao.distance(a1);
    var circleIsect = [];
    getIntersectCircleSegment(ao, ar, b1, b2, circleIsect);
    
    for(var i = 0; i < circleIsect.length; i++) {
        var iPt = circleIsect[i];
        if (isPtInArc(iPt, ao, a1, a2, sweep_flag)) {
            isectList.push(iPt);
        }
    } 
}
function getIntersectArcArc(ao, a1, a2, asweep, bo, b1, b2, bsweep, isectList) {
    var list1 = [];
    getIntersectCircleArc(ao, ao.distance(a1), bo, b1, b2, bsweep, list1);
    for(var i = 0; i < list1.length; i++) {
        if (isPtInArc(list1[i], ao, a1, a2, asweep)) {
            isectList.push(list1[i]);
        }
    }
    return;
}
function getTangentPts(ao, ar, b1, pt_list) {
    var b1_ao = b1.vectorTo(ao);
    var hyp = b1_ao.length();
    if (hyp <= ar) {
        return;
    }
    var opp = ar;
    var adj = Math.sqrt(hyp*hyp - opp*opp);
    getIntersectCircleCircle(ao, ar, b1, adj, pt_list);
}

function isPtInArc(pt, ao, a1, a2, sweep_flag) {
    var error = 0.00001;
    return isVectorInArc(ao.vectorTo(pt), ao, a1, a2, sweep_flag) ||
        pt.distance(a1) < error ||
        pt.distance(a2) < error;
}
function isVectorInArc(v, ao, a1, a2, sweep_flag) {
    var v1 = ao.vectorTo(a1);
    var v2 = v;
    var v3 = ao.vectorTo(a2);
    
    var ac1 = v1.cross(v2);
    var ac2 = v2.cross(v3);
    var ac3 = v1.cross(v3);
    
    // sweep flag is only important for 180 degree arcs
    if (sweep_flag == 0 && ac1 <= 0 && ac2 <= 0 && ac3 <= 0) {
        return true;
    } else if (sweep_flag == 1 && ac1 >= 0 && ac2 >= 0 && ac3 >= 0) {
        return true;
    } else {
        return false;
    }
}
