import 'dart:io';
import 'package:sass/sass.dart' as sass;
import 'dart:async';

void main(List<String> arguments) async {
    var dir = Directory("./static/stylesheets/");
    if (!dir.existsSync()) {
        dir = await dir.create(recursive: true);
    }
    Stream.fromIterable(arguments).forEach(compile);
}

void compile(String fname) async {
    final out = fname.replaceAll(RegExp('s[ac]ss'),'css');
    var result = sass.compileToResult(fname);
    var file = new File("./static/$out");

    if (!file.existsSync()) {
        file = await file.create();
    }
    file.writeAsString(result.css, flush: true);
}