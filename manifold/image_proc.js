function getRgba(src, row, col) {
  var h = src.height;
  var i = 4*(row*src.height + col);
  var r = src.data[i+0];
  var g = src.data[i+1];
  var b = src.data[i+2];
  var a = src.data[i+3];
  return [r, g, b, a];
}

function setRgba(dst, row, col, rgba) {
  var i = 4*(row*dst.height + col);
  var r = dst.data[i+0] = rgba[0];
  var g = dst.data[i+1] = rgba[1];
  var b = dst.data[i+2] = rgba[2];
  var a = dst.data[i+3] = rgba[3];
}

function rgbaGrayscale(rgba) {
  var y = 0.2989*rgba[0] + 0.5870*rgba[1] + 0.1140*rgba[2];
  return [y, y, y, rgba[3]];
}

function imageGrayscaleTransform(src, row, col) {
  var rgba = getRgba(src, row, col);
  return rgbaGrayscale(rgba);
}

function transformBuffer(src, dst, xform_fn) {
  var w = src.width;
  var h = src.height;
  if (dst.width != w || dst.height != h) {
    return false;
  }
  for(var row = 0; row < h; row++) {
    for(var col = 0; col < w; col++) {
      var rgba = xform_fn(src, row, col);
      setRgba(dst, row, col, rgba);
    }
  }
  return true;
}
