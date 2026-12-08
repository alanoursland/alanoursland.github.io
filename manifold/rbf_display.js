var svgns = "http://www.w3.org/2000/svg"

function displayPointList(parent, ptList, styleName) {
    for (var i = 0; i < ptList.length; i++) {
        var data = ptList[i];
        data.display = document.createElementNS(svgns, "circle");
        data.display.setAttribute("class", styleName);
        data.display.setAttribute("cx", displayScale*data[0]);
        data.display.setAttribute("cy", displayScale*data[1]);
        parent.appendChild(data.display);
    }
}

function updatePointList(parent, ptList) {
    for (var i = 0; i < ptList.length; i++) {
        var data = ptList[i];
        data.display.setAttribute("cx", displayScale*data[0]);
        data.display.setAttribute("cy", displayScale*data[1]);
    }
}

function displayPolygon(parent, ptList, styleName, negativeStyleName) {
    var d = "M" + ptList[0][0] + "," + ptList[0][1];
    for (var i = 1; i < ptList.length; i++) {
        d += "L" + ptList[i][0] + "," + ptList[i][1];
    }
    d += "Z";
    ptList.display = document.createElementNS(svgns, "path");
    if (ptList.point.negativeFeature) {
        ptList.display.setAttribute("class", negativeStyleName);
    } else {
        ptList.display.setAttribute("class", styleName);
    }
    ptList.display.setAttribute("d", d);
    parent.appendChild(ptList.display);
}

function displayPolygonList(parent, polygonList, styleName, negativeStyleName) {
    for (var i = 0; i < polygonList.length; i++) {
        displayPolygon(parent, polygonList[i], styleName, negativeStyleName);
    }
}

function undisplayList(parent, list) {
    for (var i = 0; i < list.length; i++) {
        try { parent.removeChild(list[i].display); } catch(err) {}
    }
}

function undisplayItem(parent, item) {
        parent.removeChild(item.display);
}

function updateVoronoi() {
    undisplayList(displayRoot, vgDiagram);

    // convert the feature points to display coordinates
    var displayFeatures = arrayInit2d(featurePoints.length, 2, 0);
    for (var i = 0; i < featurePoints.length; i++) {
        displayFeatures[i][0] = featurePoints[i][0] * displayScale;
        displayFeatures[i][1] = featurePoints[i][1] * displayScale;
        displayFeatures[i].negativeFeature = featurePoints[i].negativeFeature;
    }
    vgDiagram = d3.geom.voronoi(displayFeatures);
    displayPolygonList(displayRoot, vgDiagram, "voronoi_graph", "negative_voronoi_graph");
}
        
