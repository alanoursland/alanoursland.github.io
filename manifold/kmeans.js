function Feature(x, y) {
  this.x = x;
  this.y = y;
};

function Data(x, y) {
  this.x = x;
  this.y = y;
}

function Kmeans() {
  this.data = [];
  this.features = [];
  this.memberMap = new Map();
  this.distanceSqMap = null;
}
Kmeans.prototype.addData = function(x, y) {
  this.data.push(new Data(x, y));
  this.clearDistanceMap();
}
Kmeans.prototype.addFeature = function(x, y) {
  this.features.push(new Feature(x, y));
  this.updateDistanceMapForFeature(this.features.length-1);
}
Kmeans.prototype.getMembers = function(featureIndex) {
  var list = this.memberMap[featureIndex];
  if (list == undefined) {
    list = [];
    this.memberMap[featureIndex] = list;
  }
  return list;
}
Kmeans.prototype.addMember = function(dataIndex, featureIndex) {
  var members = this.getMembers(featureIndex);
  members.push(dataIndex);
}
Kmeans.prototype.getDistanceSquare = function(dataIndex, featureIndex) {
  if (this.distanceSqMap == null ) this.buildDistanceMap();
  var key = dataIndex + " " + featureIndex;
  return this.distanceSqMap[key];
};
Kmeans.prototype.setDistanceSquare = function(dataIndex, featureIndex, distanceSq) {
  var key = dataIndex + " " + featureIndex;
  this.distanceSqMap[key] = distanceSq;
}
Kmeans.prototype.clearDistanceMap = function() {
  this.distanceSqMap = null;
}
Kmeans.prototype.updateDistanceMapForFeature = function(featureIndex) {
  if (this.distanceSqMap == null ) return;
  for (var dataIndex = 0; dataIndex < this.data.length; dataIndex++) {
    var pt1 = this.data[dataIndex];
    var pt2 = this.features[featureIndex];
    var dx = pt1.x - pt2.x;
    var dy = pt1.y - pt2.y;
    distanceSq = dx*dx + dy*dy;
    this.setDistanceSquare(dataIndex, featureIndex, distanceSq);
  }
}
Kmeans.prototype.buildDistanceMap = function() {
  if (this.distanceSqMap != null ) return;
  this.distanceSqMap = new Map();
  for (var featureIndex = 0; featureIndex < this.features.length; featureIndex++) {
    this.updateDistanceMapForFeature(featureIndex);
  }
}
Kmeans.prototype.buildMembership = function() {
  // clear the previous memberships
  this.memberMap = new Map();
  for (var dataIndex = 0; dataIndex < this.data.length; dataIndex++) {
    var closestDistance = Infinity;
    var closestFeature = 0;
    for (var currentFeature = 0; currentFeature < this.features.length; currentFeature++) {
      var currentDistance = this.getDistanceSquare(dataIndex, currentFeature);
      if (currentDistance < closestDistance) {
        closestFeature = currentFeature;
        closestDistance = currentDistance;
      }
    }
    this.addMember(dataIndex, closestFeature);
  }
}
Kmeans.prototype.averageMembership = function() {
  var hasChange = false;
  for (var featureIndex = 0; featureIndex < this.features.length; featureIndex++) {
    var members = this.getMembers(featureIndex);
    if (members.length == 0) continue;
    var sumX = 0;
    var sumY = 0;
    for (var memberIndex = 0; memberIndex < members.length; memberIndex++) {
      var pt = this.data[members[memberIndex]];
      sumX += pt.x;
      sumY += pt.y;
    }
    var feature = this.features[featureIndex];
    var newX = sumX / members.length;
    var newY = sumY / members.length;
    if (newX != feature.x || newY != feature.y) {
      feature.x = newX;
      feature.y = newY;
      hasChange = true;
      this.updateDistanceMapForFeature(featureIndex);
    }
  }
  // if (hasChange) {
  //   this.clearDistanceMap();
  // }
  return hasChange;
}
Kmeans.prototype.update = function() {
  this.buildMembership();
  return this.averageMembership();
};
Kmeans.prototype.sampleData = function() {
  var i = Math.floor(Math.random() * this.data.length);
  return this.data[i];
}
Kmeans.prototype.getWorstFeature = function() {
  var worstFeature = 0;
  var maxError = 0;
  for (var featureIndex = 0; featureIndex < this.features.length; featureIndex++) {
    var error = 0;
    var members = this.getMembers(featureIndex);
    for (var memberIndex = 0; memberIndex < members.length; memberIndex++) {
      var dataIndex = members[memberIndex];
      error += this.getDistanceSquare(dataIndex, featureIndex);
    }
    if (error > maxError) {
      maxError = error;
      worstFeature = featureIndex;
    }
  }
  return worstFeature;
}
Kmeans.prototype.getClosestNotEqualData = function(featureIndex) {
  var members = this.getMembers(featureIndex);
  if (members.length == 1) {
    return members[0];
  }
  if (members.length == 0) {
    throw "Feature has zero members. Bad stuff happens";
    return -1;
  }
  var minDistance = Infinity;
  var minData = 0;
  for (var memberIndex = 0; memberIndex < members.length; memberIndex++) {
    var dataIndex = members[memberIndex];
    var distanceSq = this.getDistanceSquare(dataIndex, featureIndex);
    if (distanceSq == 0) continue;
    if (distanceSq < minDistance) {
      minDistance = distanceSq;
      minData = dataIndex;
    }
  }
  if (minDistance == Infinity) {
    minData = Math.floor(Math.random() * this.data.length);
  }
  return minData;
}
Kmeans.prototype.splitFeatureWithMaxOffset = function() {
  var worstDistance = 0;
  var worstFeature = 0;
  var worstData = 0;
  var worstSum = 0;
  for (var featureIndex = 0; featureIndex < data.kmeans.features.length; featureIndex++) {
    var closestPt = data.kmeans.getClosestNotEqualData(featureIndex);
    var closestDistance = data.kmeans.getDistanceSquare(closestPt, featureIndex);
    worstSum += closestDistance;
    if (closestDistance > worstDistance) {
      worstDistance = closestDistance;
      worstFeature = featureIndex;
      worstData = closestPt;
    }
  }
  var pt = data.kmeans.data[worstData];
  data.kmeans.addFeature(pt.x, pt.y);
  return pt;
}
Kmeans.prototype.removeSamples = function(n) {
  this.clearDistanceMap();
  for (; n > 0; n--) {
    var i = Math.floor(Math.random() * this.data.length);
    this.data.splice(i, 1);
  }
}
Kmeans.prototype.findClosestFeature = function(pt) {
  var bestIndex = 0;
  var bestDistance = Infinity;
  for (var i = 0; i < this.features.length; i++) {
    var f = this.features[i];
    var dx = f.x - pt[0];
    var dy = f.y - pt[1];
    var distSq = dx * dx + dy * dy;
    if (distSq < bestDistance) {
      bestIndex = i;
      bestDistance = distSq;
    }
  }
  return bestIndex;
}
