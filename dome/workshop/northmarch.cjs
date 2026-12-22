'use strict';
module.exports = ({ river }) => {
  const road = {
    seed: 56,
    eye: 1.55,
    colors: river,
    pose: [18, 14, 71],
    haze: [39, 56, 70],
    fog: 247,
    ridges: [4.1, 2.4, 1.14, 0.36],
    build: require('./camp.cjs'),
  };
  const standfast = {
    seed: 773,
    eye: 2.24,
    colors: river,
    pose: [-5, 9.5, 59],
    ridges: [2.7, 1.8, 0.85, 0.39],
    fog: 317,
    build: require('./standfast.cjs'),
  };

  return { road, standfast };
};
