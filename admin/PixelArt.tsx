// The four counters share a small pixel grid with the public site's favicon.
const icons = {
  book: {
    colors: ['#254bb7', '#4b82fa', '#7eafff', '#b3d0ff'],
    sprite: [
      '  ############  ',
      ' #+===========# ',
      ' #-++++++++++=# ',
      ' #-+.........=# ',
      ' #-+=========#  ',
      ' #-+======++=#  ',
      ' #-+.....====#  ',
      ' #-+=========#  ',
      ' #-+=========#  ',
      ' #-+=========#  ',
      ' #-+=========#  ',
      ' #+###########  ',
      ' #...........#  ',
      ' #----***----#  ',
      '  ####***#####  ',
      '      * *       ',
    ],
  },
  plane: {
    colors: ['#098275', '#24c5a2', '#66e7c6', '#b0f9df'],
    sprite: [
      '              ##',
      '            ##+#',
      '          ##.+# ',
      '        ##..++# ',
      '      ##..+++#  ',
      '    ##..+++=+#  ',
      '  ##..+++#++#   ',
      '##..+++##.+#    ',
      '#-+++##..++#    ',
      ' ##+#==.++#     ',
      '   #==#+++#     ',
      '   #=##=+#      ',
      '   ##  #+#      ',
      '   #    #       ',
    ],
  },
  draft: {
    colors: ['#be681c', '#ffad34', '#ffcd60', '#ffe5a8'],
    sprite: [
      '  ########   ## ',
      ' #........# #**#',
      ' #.------.##***#',
      ' #........#-**# ',
      ' #.+++++.#=#-#  ',
      ' #......#=++#   ',
      ' #.+++.#=++#    ',
      ' #....#=++#     ',
      ' #...#=++#-#    ',
      ' #...#-+#.-#    ',
      ' #..####..-#    ',
      ' #........-#    ',
      ' #.++++++.-#    ',
      ' #........-#    ',
      ' #---------#    ',
      '  #########     ',
    ],
  },
  folder: {
    colors: ['#7044c0', '#965bf5', '#b18aff', '#d8c3ff'],
    sprite: [
      ' #####          ',
      '#+++++#         ',
      '#+====######### ',
      '#+====++++++++# ',
      '#+============# ',
      '################',
      '#------------++#',
      '#+++++++++++++=#',
      '#+++++++++++++=#',
      '#+++++++++++++=#',
      '#+++++++++++++=#',
      '#+++++++++++++=#',
      '#=============# ',
      ' #############  ',
    ],
  },
}

export function PixelArt({ kind }: { kind: keyof typeof icons }) {
  const { colors, sprite } = icons[kind]
  const palette = [...colors, '#fff', '#ff7970']
  return <svg aria-hidden="true" viewBox="0 0 28 22" shapeRendering="crispEdges" className="pixel-stat">
    <path fill={colors[3]} d="M6 20h16v1H6z M2 5h1v1H2z M25 11h1v1h-1z M13 1h1v1h-1z"/>
    <path fill={colors[2]} d="M24 2h1v1h1v1h-1v1h-1V4h-1V3h1z M3 13h1v1h1v1H4v1H3v-1H2v-1h1z M23 17h1v1h-1z"/>
    <g transform={'translate(6 ' + Math.floor((23 - sprite.length) / 2) + ')'}>
      {palette.map((color, i) => <path key={i} fill={color} d={sprite.map((row, y) =>
        [...row].map((char, x) => char === '#=+-.*'[i] ? `M${x} ${y}h1v1h-1z` : '').join('')).join('')}/>)}
    </g>
  </svg>
}
