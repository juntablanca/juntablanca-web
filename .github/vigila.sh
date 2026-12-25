#!/bin/bash
W=https://juntablanca.com
T=$(mktemp -d)
mal() { echo "FALLO: $1"; F=1; }
revisa() {
  F=0
  for p in "" en/ aviso-legal privacidad cookies condiciones; do
    [ "$(curl -s -m 20 -o /dev/null -w '%{http_code}' "$W/$p")" = 200 ] || mal "no abre /$p"
  done
  for f in web.js piso3d.js estilos.css; do
    curl -s -m 20 "$W/$f" -o "$T/$f"; cmp -s "$T/$f" "$f" || mal "$f no es el nuestro"
  done
  for p in index.html en/index.html; do
    curl -s -m 20 "$W/${p%index.html}" -o "$T/p"
    a=$(grep -oE '<script[^>]*src=[^>]*>|<iframe[^>]*>' "$T/p" | sort); b=$(grep -oE '<script[^>]*src=[^>]*>|<iframe[^>]*>' "$p" | sort)
    [ "$a" = "$b" ] || mal "programas distintos en $p"
    grep -q 'name="form-name" value="visita"' "$T/p" || mal "falta el formulario en $p"
  done
  curl -sI -m 20 "$W/" | tr -d '\r' > "$T/c"
  c=$(sed -n 's/^ *Content-Security-Policy = "\(.*\)"$/\1/p' netlify.toml)
  [ -n "$c" ] && grep -qiF "content-security-policy: $c" "$T/c" || mal "la política de seguridad ha cambiado"
  for h in strict-transport-security x-frame-options x-content-type-options; do grep -qi "^$h:" "$T/c" || mal "falta $h"; done
  [ "$(curl -s -m 20 -o /dev/null -w '%{http_code} %{redirect_url}' http://juntablanca.com/)" = "301 $W/" ] || mal "http no lleva a https"
  curl -s -m 20 "$W/api/dias" | grep -q '"ocupados"' || mal "la agenda no responde"
  echo | openssl s_client -connect juntablanca.com:443 -servername juntablanca.com 2>/dev/null | openssl x509 -noout -checkend 1209600 >/dev/null || mal "el certificado caduca en menos de 14 días"
  return $F
}
for i in 1 2 3; do
  revisa && { echo "Todo bien"; exit 0; }
  [ $i = 3 ] || sleep "${PAUSA:-60}"
done
exit 1
