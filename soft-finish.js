// A velvet rim and fine nap on the standard material. No per-model normal
// maps or additional render passes. Use local coordinates so the pile moves
// with each surface, and fade the grain before it aliases in the distance.
function velvetShader(shader) {
  shader.vertexShader = "varying vec3 fabricPoint;\n" + shader.vertexShader.replace(
    '#include <begin_vertex>', '#include <begin_vertex>\nfabricPoint = position;'
  );
  shader.fragmentShader = "varying vec3 fabricPoint;\n" + shader.fragmentShader.replace(
    '#include <opaque_fragment>', `
      vec3 pile = fract(floor(fabricPoint * 115.) * vec3(.1031,.11369,.13787));
      pile += dot(pile, pile.yzx + 19.19);
      float grain = fract((pile.x + pile.y) * pile.z) - .5;
      float fuzz = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.8);
      outgoingLight *= .96 + grain * (.09 + .16 * (1. - smoothstep(.005, .04, length(fwidth(fabricPoint)))));
      outgoingLight += fuzz * (.064 + .34 * sqrt(diffuseColor.rgb));
      #include <opaque_fragment>
    `
  );
}

const trim = new Set([0xe8b54e,0xd7aa55,0xedaf46,0xffd06b,0xefd074]);
export function soften(group) {
  group.traverse(({material}) => {
    if (!material?.isMeshStandardMaterial || material.roughness < .45) return;
    if (trim.has(material.color.getHex())) {
      material.roughness = .38;
      material.metalness = .23;
    } else {
      material.roughness = .92;
      material.onBeforeCompile = velvetShader;
    }
  });
}
