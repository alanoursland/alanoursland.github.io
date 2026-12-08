function sampleDataPoint(order, rng) {
    var result = [];
    for (var i=0; i < order; i++) {
        result.push(rng());
    }
    return result;
}

function sampleDataPointList(count, order, rng) {
    var result = [];
    for (var i=0; i < count; i++) {
        result.push(sampleDataPoint(order, rng));
    }
    return result;
}

function vectorTo(pt1, pt2) {
    var result = [];
    for (var i=0; i < pt1.length; i++) {
        result.push(pt2[i] - pt1[i]);
    }
    return result;
}

function mapSquare(a) { return a*a; }
function reduceSum(a, b) { return a+b; }
function mapBindScale(scaleFactor) { return function(currentValue) { return currentValue * scaleFactor; } }

function distanceSquare(pt1, pt2) {
    var vector = vectorTo(pt1, pt2);
    return vector.map(mapSquare).reduce(reduceSum);
}

function arrayNormalize(list) {
    var total = Math.sqrt(list.map(mapSquare).reduce(reduceSum));
    return list.map(function(a) { return a/total; });
}

function arrayScale(list, k) {
    var result = [];
    for (var i = 0; i < list.length; i++) {
        result.push(k * list[i]);
    }
    return result;
}

var membershipVariance = 50;
function membershipFunction(d2) {
    return Math.exp(-membershipVariance*d2);
}

function arrayDifference(a, b) {
    var result = [];
    for (var i = 0; i < a.length; i++) {
        result.push(b[i] - a[i]);
    }
    return result;
}

function arrayAddInPlace(a, b) {
    for (var i = 0; i < a.length; i++) {
        a[i] += b[i];
    }
    return a;
}

function arrayScaleInPlace(a, k) {
    for (var i = 0; i < a.length; i++) {
        a[i] = k * a[i];
    }
    return a;
}

function valueEntropy(p) {
    if (p == 0) return 0;
    return p * Math.log(p) / Math.log(2);
}

function arrayEntropy(list) {
    var result = 0;
    for (var j = 0; j < list.length; j++) {
        result += valueEntropy(list[j]);
    }
    return result;
}
function ptListDistanceSquares(pt, ptList) {
    var result = [];
    result.length = ptList.length;
    for (var i = 0; i < ptList.length; i++) {
        result[i] = distanceSquare(pt, ptList[i]);
    }
    return result;
}

function arrayInit(count, initialValue) {
    var result = [];
    result.length = count;
    result.fill(initialValue);
    return result;
}

function arrayInit2d(count1, count2, initialValue) {
    var result = [];
    result.length = count1;
    for (var i = 0; i < result.length; i++) {
        result[i] = arrayInit(count2, initialValue);
    }
    return result;
}

function arrayMaxIndex(list) {
    var result = 0;
    for (var j = 0; j < list.length; j++) {
        if (list[j] > list[result]) {
            result = j;
        }
    }
    return result;
}

function arrayMinIndex(list) {
    var result = 0;
    for (var j = 0; j < list.length; j++) {
        if (list[j] < list[result]) {
            result = j;
        }
    }
    return result;
}

function arraySortedIndexes(list) {
    var result = arrayInit(list.length, null);
    result.forEach(function(currentValue, index, array) { return array[index] = [index, list[index]]; });
    result.sort(function(a, b) { return b[1] - a[1]; });
    return result.map(function(a) { return a[0];});
}
