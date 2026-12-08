function calculateDistances(features, data) {
    var distances = arrayInit2d(data.length, features.length, 0);
    for (var i = 0; i < distances.length; i++) {
        distances[i] = ptListDistanceSquares(data[i], features);
    }
    for (var i = 0; i < distances.length; i++) {
        distances[i].pt = data[i];
    }
    return distances;
}

function updateKMeans(features, data, distances, classificationCounts, learningRate) {
    if (!learningRate) {
        learningRate = 1.0;
    }
    for (var i = 0; i < distances.length; i++) {
        distances[i].owner = arrayMinIndex(distances[i]);
    }

    var newFeatures = arrayInit2d(features.length, 2, 0);
    newFeatures.forEach(function(currentValue) {currentValue.count = 0;});
    classificationCounts.fill(0);
    for (var i = 0; i < distances.length; i++) {
        var feature = newFeatures[distances[i].owner];
        arrayAddInPlace(feature, distances[i].pt);
        feature.count++;
        classificationCounts[distances[i].owner]++;
    }
    newFeatures.forEach(function(currentValue) {
        if (currentValue.count > 0) {
            arrayScaleInPlace(currentValue, 1/currentValue.count);
        }
    });

    // copy the new points to the features
    for (var i = 0; i < features.length; i++) {
        if (newFeatures[i].count > 0) {
            features[i][0] = (1-learningRate)*features[i][0] + learningRate*newFeatures[i][0];
            features[i][1] = (1-learningRate)*features[i][1] + learningRate*newFeatures[i][1];
        }
    }
}

function updateKMeansEntropy(features, data, distances, classificationCounts, learningRate) {
    // calculate membership percentage
    var membership = arrayInit(distances.length, null);
    for (var i = 0; i < membership.length; i++) {
        membership[i] = arrayNormalize(distances[i].map(membershipFunction));
    }
    // set the source point
    for (var i = 0; i < membership.length; i++) {
        membership[i].pt = distances[i].pt;
    }
    // find the ownership preferences for each point
    membership.forEach(function(currentValue) { currentValue.ownerOrder = arraySortedIndexes(currentValue); });

    // find the entropy of each point
    membership.forEach(function(currentValue) { currentValue.entropy = -arrayEntropy(currentValue); });

    // we want to process the data points in order from most certain to least certain
    membership.sort(function(a, b) { return a.entropy - b.entropy});

    // count the positive features
    var featureCount = features.reduce(function(a, b) {return a + (b.negativeFeature?0:1);}, 0);
    var targetCount = data.length / featureCount;

    var newFeatures = arrayInit2d(features.length, 2, 0);
    newFeatures.forEach(function(currentValue) {currentValue.count = 0;});
    classificationCounts.fill(0);
    for (var i = 0; i < membership.length; i++) {
        // classificationCounts is the actual nearest assignment
        classificationCounts[membership[i].ownerOrder[0]]++;
        for (var j = 0; j < features.length; j++) {
            var featureIndex = membership[i].ownerOrder[j];
            var feature = newFeatures[featureIndex];
            if (features[featureIndex].negativeFeature) {
                // don't do anything to negative features
            } else if (feature.count < targetCount) {
                // we need to add more data to this feature
                arrayAddInPlace(feature, membership[i].pt);
                feature.count++;
                // stop processing this data
                break;
            } else {
                // We have added enough data to this feature. Try the next feature.
                // TODO: What if we sampled the next owner?
            }
        }
    }
    // use the average of the added points
    newFeatures.forEach(function(currentValue) {
        if (currentValue.count > 0) {
            arrayScaleInPlace(currentValue, 1/currentValue.count);
        }
    });

    // this doesn't always converge so we only move halfway to the new mean
    for (var i = 0; i < features.length; i++) {
        if (newFeatures[i].count > 0) {
            features[i][0] = (1-learningRate)*features[i][0] + learningRate*newFeatures[i][0];
            features[i][1] = (1-learningRate)*features[i][1] + learningRate*newFeatures[i][1];
        }
    }
}

function updateSoftKMeansEntropy(features, data, distances, classificationCounts, learningRate) {
    // calculate membership percentage
    var membership = arrayInit(distances.length, null);
    for (var i = 0; i < membership.length; i++) {
        membership[i] = arrayNormalize(distances[i].map(membershipFunction));
    }
    // set the source point
    for (var i = 0; i < membership.length; i++) {
        membership[i].pt = distances[i].pt;
    }
    // find the ownership preferences for each point
    membership.forEach(function(currentValue) { currentValue.ownerOrder = arraySortedIndexes(currentValue); });

    // find the entropy of each point
    membership.forEach(function(currentValue) { currentValue.entropy = -arrayEntropy(currentValue); });

    // we want to process the data points in order from most certain to least certain
    membership.sort(function(a, b) { return a.entropy - b.entropy});

    // count the positive features
    var featureCount = features.reduce(function(a, b) {return a + (b.negativeFeature?0:1);}, 0);
    var targetCount = data.length / featureCount;

    var newFeatures = arrayInit2d(features.length, 2, 0);
    newFeatures.forEach(function(currentValue) {currentValue.count = 0;});
    newFeatures.forEach(function(currentValue) {currentValue.totalWeight = 0;});
    classificationCounts.fill(0);
    for (var i = 0; i < membership.length; i++) {
        // classificationCounts is the actual nearest assignment
        classificationCounts[membership[i].ownerOrder[0]]++;
        for (var j = 0; j < features.length; j++) {
            var featureIndex = membership[i].ownerOrder[j];
            var feature = newFeatures[featureIndex];
            if (features[featureIndex].negativeFeature) {
                // don't do anything to negative features
            } else if (feature.count < targetCount) {
                // we need to add more data to this feature
                arrayAddInPlace(feature, arrayScale(membership[i].pt, membership[i][featureIndex]));
                feature.count++;
                feature.totalWeight += membership[i][featureIndex];
                // stop processing this data
                break;
            } else {
                // We have added enough data to this feature. Try the next feature.
                // TODO: What if we sampled the next owner?
            }
        }
    }
    // use the average of the added points
    newFeatures.forEach(function(currentValue) {
        if (currentValue.count > 0) {
            arrayScaleInPlace(currentValue, 1/currentValue.totalWeight);
        }
    });

    for (var i = 0; i < features.length; i++) {
        if (newFeatures[i].count > 0) {
            features[i][0] = (1-learningRate)*features[i][0] + learningRate*newFeatures[i][0];
            features[i][1] = (1-learningRate)*features[i][1] + learningRate*newFeatures[i][1];
        }
    }
}

function updateNegativeRepulse(features, data, distances, learningRate) {
    if (!learningRate) {
        learningRate = 0.1;
    }
    
    distances = calculateDistances(features, data);
    distances.forEach(function(cv){cv.owner = arrayMinIndex(cv);});
    
    var correction = arrayInit2d(features.length, 2, 0);
    correction.forEach(function(currentValue) {currentValue.count = 0;});
    for (var i = 0; i < distances.length; i++) {
        var featureIndex = distances[i].owner;
        var feature = features[featureIndex];
        if (feature.negativeFeature) {
            var err = correction[featureIndex];
            var diff = arrayDifference(data[i], features[distances[i].owner]);
            diff = arrayNormalize(diff);
//            console.log(diff, distances[i][featureIndex]);
            arrayAddInPlace(err, arrayScaleInPlace(diff, membershipFunction(distances[i][featureIndex])));
            err.count++;
        }
    }
//    console.log("features.negativeFeature = ", features.map(function(cv){return cv.negativeFeature;}));
//    console.log("distances.owner = ", distances.map(function(cv){return cv.owner;}));
    correction.forEach(function(currentValue) {
        if (currentValue.count > 0) {
            arrayScaleInPlace(currentValue, learningRate/currentValue.count);
        }
    });

    // copy the new points to the features
//    console.log("correction.x = ", correction.map(function(cv){return cv[0];}));
//    console.log("correction.count = ", correction.map(function(cv){return cv.count;}));
//    console.log("correction", correction);
    for (var i = 0; i < features.length; i++) {
        if (correction[i].count > 0) {
            features[i][0] += correction[i][0];
            features[i][1] += correction[i][1];
//            console.log(i, features[i], correction[i]);
        }
    }
    
    // validate the new distances are larger than the old
//    var newDistances = calculateDistances(features, data);
//    for (var i = 0; i < features.length; i++) {
//        console.log(i, features[i].negativeFeature, newDistances[i][0] - distances[i][0]);
//    }
    
}