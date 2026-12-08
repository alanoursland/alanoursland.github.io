// library to draw guitar chords
var svgNS = 'http://www.w3.org/2000/svg';
function applyAttributes(element, values) {
    for(var i in values) {
        element.setAttribute(i, values[i]);
    }
}

function appendChildren(parent, children) {
    for(var i in children) {
        parent.appendChild(children[i]);
    }
}

function createNeckBody() {
    var w0 = 42;
    var w12 = 53;
    var w23 = 57;
    var h12 = 314;
    var h23 = 462;


    var elem = document.createElementNS(svgNS, 'path');
    applyAttributes(
        elem, 
        {d:'M-21,0,L21,0,L26.5,314,L-26.5,314,z',
         transform: 'translate(100,0)', 
         fill: 'none', stroke: 'DarkGoldenrod', fill:"Tan", 'stroke-width':0.75});
        return elem;
}

var nutWidth = 5;
function createNut() {
    var line = document.createElementNS(svgNS, 'line');
    applyAttributes(
        line,
        {x1: 0, x2: 100, y1: 0, y2: 0, class: 'basic', 'stroke-width': nutWidth});
    return line;
}

var fretWidth = 1;
var fretSpacing = 30;
function createFret(index) {
    var line = document.createElementNS(svgNS, 'line');
    var y = fretSpacing*index;
    applyAttributes(
        line,
        {x1: 0, x2: 100, y1: y, y2: y, class: 'basic', 'stroke-width': fretWidth});
    return line;
}

function stringWidth(index) {
    return 1 + (index-1) * 0.2;
}
function stringX(index) {
    var width = stringWidth(index);
    var x = 20*(6-index);
    if (index == 6) {
        x += width/4;
    }
    if (index == 1) {
        x -= width / 2;
    }
    return x;
}

function createString(index, width=0) {
    var line = document.createElementNS(svgNS, 'line');
    if (width == 0) {
        width = stringWidth(index);
    }
    var y1 = 0;
    var y2 = 5*fretSpacing;
    var x = stringX(index);
    applyAttributes(
        line,
        {x1: x, x2: x, y1: y1, y2: y2, class: 'basic', 'stroke-width': width});
    return line;
}

function createStringLabel(index, label) {
    var text = document.createElementNS(svgNS, 'text');
    var y = 0;
    var x = 20*(6-index);
    var width = 1 + (index-1) * 0.2;
    if (index == 6) {
        x += width / 2;
    }
    if (index == 1) {
        x -= width / 2;
    }
    applyAttributes(
        text,
        {x: x, y: y, 'font-size': 5, 'font-family': 'arial', 'text-anchor': 'middle'});
    text.innerHTML = label;
    return text;
}


function createFretLabel(index, labelPosition=undefined) {
    if (labelPosition == undefined) {
        labelPosition = index;
    }
    var fret = document.createElementNS(svgNS, 'text');
    var x = 0;
    var y = fretSpacing*labelPosition - fretSpacing / 2 + 5;
    applyAttributes(
        fret,
        {x: x, y: y, 'font-size': 5, 'font-family': 'arial', 'text-anchor': 'middle'});
    fret.innerHTML = index;
    return fret;
}

function fretStringDot(string_index, fret_index, fill='red') {
    var dot = document.createElementNS(svgNS, 'circle');
    applyAttributes(
        dot,
        {cx: 0, cy: 0, r: 5, 'fill': fill, 'stroke': 'black', 'stroke-width':0.5});
    return dot;        
}

function fretStringLabel(finger_index, fill='white') {
    var fontSize = 5;
    var number = document.createElementNS(svgNS, 'text');
    applyAttributes(number, {x: 0, y: fontSize/3, 'font-size': fontSize, 'font-family': 'arial', 'fill':fill, 'text-anchor': 'middle'});
    number.innerHTML = finger_index;
    return number;
}

function fretString(string_index, fret_index, finger_index, finger_fill='red', finger_label_fill='white') {
    var g = document.createElementNS(svgNS, 'g');
    var x = 20*(6-string_index);
    var y = fretSpacing*fret_index - fretSpacing / 2 + 2.5;
    var width = 1 + (string_index-1) * 0.2;
    if (string_index == 6) {
        x += width / 2;
    }
    if (string_index == 1) {
        x -= width / 2;
    }
    applyAttributes(
        g,
        {transform: "translate("+x+","+y+")",}
    );
    appendChildren(
        g,
        [fretStringDot(string_index, fret_index, finger_fill),
         fretStringLabel(finger_index, finger_label_fill)
        ]);
    return g;
}

function openString(string_index) {
    var o = document.createElementNS(svgNS, 'circle');
    applyAttributes(o, {cx:stringX(string_index), cy:-6, r:2, fill: 'none', stroke: 'black', 'stroke-width':0.75});
    return o;
}
function closeString(string_index) {
    var x = document.createElementNS(svgNS, 'path');
    applyAttributes(
        x, 
        {d:'M-2,-2l4,4M-2,2l4,-4',
         transform: 'translate('+stringX(string_index)+',-6)', 
         fill: 'none', stroke: 'black', 'stroke-width':0.75});
    return x;
}

var X = null;
var O = 0;
var _ = ""
function createChord(frets, fingers, finger_fill='red', finger_label_fill='white') {
    // frets for strings 6, 5, 4, 3, 2, 1
    // fingers for strings 6, 5, 4, 3, 2, 1
    var g = document.createElementNS(svgNS, 'g');
    for (var i = 6; i > 0; i--) {
        var fret = frets[6-i];
        var finger = fingers[6-i];
        if (fret == X || fret == 'X') {
            g.appendChild(closeString(i));
        } else if (fret == O || fret == 'O') {
            g.appendChild(openString(i));
        } else {
            g.appendChild(fretString(i, fret, finger, finger_fill, finger_label_fill));
        }
    }
    return g;
}

function chord_rest() {
    return createChord([X, X, X, X, X, X],
                       [_, _, _, _, _, _]);
}
function chord_A() {
    return createChord([X, O, 2, 2, 2, O],
                       [_, _, 1, 2, 3, _]);
}
function chord_C() {
    return createChord([X, 3, 2, 0, 1, O],
                       [_, 3, 2, _, 1, _]);
}
function chord_D() {
    return createChord([X, X, O, 2, 3, 2],
                       [_, _, _, 1, 3, 2]);
}
function chord_E() {
    return createChord([O, 2, 2, 1, O, O],
                       [_, 2, 3, 1, _, _]);
}
function chord_F() {
    return createChord([1, 3, 3, 2, 1, 1],
                       [1, 3, 4, 2, 1, 1]);
}
function chord_G() {
    return createChord([3, 2, O, O, O, 3],
                       [2, 1, _, _, _, 3]);
}
function chord_Am() {
    return createChord([X, O, 2, 2, 1, O],
                       [_, _, 2, 3, 1, _]);
}
function chord_Dm() {
    return createChord([X, X, O, 2, 3, 1],
                       [_, _, _, 2, 3, 1]);
}
function chord_Em() {
    return createChord([O, 2, 2, O, O, O],
                       [_, 2, 3, _, _, _]);
}
function chord_A7() {
    return createChord([X, O, 2, O, 2, O],
                       [_, _, 2, _, 3, _]);
}
function chord_B7() {
    return createChord([X, 2, 1, 2, O, 2],
                       [_, 2, 1, 3, _, 4]);
}
function chord_C7() {
    return createChord([X, 3, 2, 3, 1, O],
                       [_, 3, 2, 4, 1, _]);
}
function chord_D7() {
    return createChord([X, X, O, 2, 1, 2],
                       [_, _, _, 2, 1, 3]);
}
function chord_E7() {
    return createChord([O, 2, O, 1, O, O],
                       [_, 2, _, 1, _, _]);
}
function chord_G7() {
    return createChord([3, 2, O, O, O, 1],
                       [3, 2, _, _, _, 1]);
}

/*
    return createChord([X, X, O, 2, 3, 2],
                       [_, _, _, _, _, _]);

*/

