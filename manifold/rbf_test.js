/**
 * @fileoverview Description of this file.
 */

// goog.setTestOnly();

var space = new FeatureSpace(2);

var controlPoints = new DataPointList();
for(var i =0; i < 100; i++) {
  var sample = space.sample(Math.random);
  controlPoints.list_.push(sample);
}

var featurePoints = new DataPointList();
for(var i =0; i < 10; i++) {
  var sample = space.sample(Math.random);
  featurePoints.list_.push(sample);
}
