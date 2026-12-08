"""Pruebas para el esquema de demostración. Ejecutar con Python 3 y la API activa."""
import json
import os
import secrets
import urllib.error
import urllib.request

BASE = os.getenv("AULA_API", "http://127.0.0.1:9090/api")
http = urllib.request.build_opener(urllib.request.ProxyHandler({}))
total = 0


def pedir(metodo, ruta, token=None, datos=None, esperado=200):
    global total
    cabeceras = {"Content-Type": "application/json"}
    if token:
        cabeceras["Authorization"] = "Bearer " + token
    cuerpo = None if datos is None else json.dumps(datos).encode()
    peticion = urllib.request.Request(BASE + ruta, cuerpo, cabeceras, method=metodo)
    try:
        respuesta = http.open(peticion, timeout=10)
    except urllib.error.HTTPError as error:
        respuesta = error
    with respuesta:
        estado = respuesta.status
        raw = respuesta.read()
    assert estado == esperado, f"{metodo} {ruta}: esperado {esperado}, recibido {estado}. {raw[:250]}"
    total += 1
    print(f"OK {estado} {metodo} {ruta}")
    return json.loads(raw) if raw else None


def ingresar(dni):
    return pedir("POST", "/login", datos={"dni": dni, "password": "AulaDemo2026!"})["token"]


def pruebas():
    pedir("GET", "/cursos", esperado=401)
    pedir("POST", "/login", datos={"dni": "71000001", "password": "incorrecta"}, esperado=401)
    admin, prof, est, otro = [ingresar(f"7100000{i}") for i in range(1, 5)]
    pedir("GET", "/usuarios", est, esperado=403)
    pedir("GET", "/reporte", prof, esperado=403)
    assert pedir("GET", "/reporte", admin)["usuarios"] >= 4
    assert {c["id"] for c in pedir("GET", "/cursos", prof)} == {1}
    assert {c["id"] for c in pedir("GET", "/cursos", otro)} == {2}
    pedir("GET", "/cursos/1", otro, esperado=404)
    assert [a["id"] for a in pedir("GET", "/cursos/1/alumnos", prof)] == [1]
    pedir("GET", "/cursos/1/alumnos", est, esperado=403)
    assert len(pedir("GET", "/gestion/cursos/1/participantes", admin)) == 2
    pedir("GET", "/gestion/cursos/1/participantes", est, esperado=403)
    pedir("POST", "/gestion/cursos/1/docentes", admin, {"dni":"71000002"}, 409)
    pedir("POST", "/gestion/cursos/1/matriculas", admin, {"dni":"71000001"}, 400)
    pedir("DELETE", "/usuarios/1", admin, esperado=409)
    libreta = "/cursos/1/libreta"
    ruta_b2 = libreta + "/1/2"
    def cambio(p, f, anterior_p=None, anterior_f=None):
        return dict(parcial=p, examenFinal=f, parcialAnterior=anterior_p, finalAnterior=anterior_f)
    assert all(f["resultado"] is None for f in pedir("GET", "/cursos/2/libreta", otro))
    pedir("PUT", ruta_b2, est, cambio(15,18), 403)
    pedir("PUT", "/cursos/2/libreta/2/2", prof, cambio(15,18), 404)
    pedir("PUT", ruta_b2, prof, cambio(21,18), 400)
    pedir("PUT", ruta_b2, prof, cambio(0,None))
    fila = pedir("GET", libreta, est)[1]
    assert fila["parcial"] == 0 and fila["resultado"] is None and fila["registroParcial"]
    pedir("PUT", ruta_b2, admin, cambio(16,18,0,None))
    fila2 = pedir("GET", libreta, est)[1]
    assert fila2["resultado"] == 17.2 and fila2["registroParcial"] == fila["registroParcial"] and fila2["edicionParcial"]
    pedir("PUT", ruta_b2, prof, cambio(14,16,0,None), 409)
    assert pedir("GET", libreta, est)[0]["examenFinal"] is None
    pedir("PUT", ruta_b2, admin, cambio(None,None,16,18))
    dni = str(80000000 + secrets.randbelow(10000000))
    u = dict(dni=dni, nombre="Prueba", apellido="Temporal", email=dni+"@aula.test", rol=3, password="Temporal123!")
    curso = dict(nombre="Prueba "+dni, descripcion="Ensayo funcional", seccion=2)
    pendientes = []
    try:
        pedir("POST", "/usuarios", admin, u, 201)
        uid = next(x["id"] for x in pedir("GET", "/usuarios", admin) if x["dni"] == dni)
        pendientes.append(("/usuarios/"+str(uid), admin))
        u["apellido"] = "Editado"
        pedir("PUT", "/usuarios/"+str(uid), admin, u)
        assert any(x["id"] == uid and x["apellido"] == "Editado" for x in pedir("GET", "/usuarios", admin))
        pedir("POST", "/usuarios", admin, u, 409)
        pedir("POST", "/cursos", est, curso, 403)
        pedir("POST", "/cursos", admin, curso, 201)
        cid = next(c["id"] for c in pedir("GET", "/cursos", admin) if c["nombre"] == curso["nombre"])
        ruta = "/cursos/"+str(cid)
        pendientes.append((ruta, admin))
        curso["descripcion"] = "Modificada"
        pedir("PUT", ruta, admin, curso)
        assert pedir("GET", ruta, admin)["descripcion"] == "Modificada"
        # El dato de muestra ocupa el número 1. Se requiere libre el número 2.
        nota = dict(alumno=1, numero=2, nombre="Ensayo temporal", calificacion=18)
        pedir("POST", "/cursos/1/notas", prof, nota, 201)
        notas = pedir("GET", "/cursos/1/notas", est)
        n = next(n for n in notas if n["nombre"] == nota["nombre"])
        ruta_nota = "/cursos/1/notas/"+str(n["id"])
        pendientes.append((ruta_nota, prof))
        assert float(n["promedio"]) == 17.2
        pedir("POST", "/cursos/1/notas", prof, nota, 409)
        pedir("POST", "/cursos/1/notas", prof, dict(nota, numero=4), 400)
        nota["calificacion"] = 20
        pedir("PUT", ruta_nota, prof, nota)
        assert float(pedir("GET", "/cursos/1/notas", est)[0]["promedio"]) == 18.4
        pedir("GET", "/cursos/1/notas", otro, esperado=404)
    finally:
        for ruta, token in reversed(pendientes):
            pedir("DELETE", ruta, token, esperado=204)
    assert all(x["dni"] != dni for x in pedir("GET", "/usuarios", admin))
    pedir("GET", "/cursos/"+str(cid), admin, esperado=404)
    print(f"{total} respuestas HTTP verificadas; datos temporales eliminados.")


if __name__ == "__main__":
    pruebas()
