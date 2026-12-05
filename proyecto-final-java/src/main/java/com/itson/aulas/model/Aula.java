package com.itson.aulas.model;

import java.io.Serializable;

/**
 * JavaBean que representa un aula teorica o laboratorio con su equipamiento.
 */
public class Aula implements Serializable {
    private static final long serialVersionUID = 1L;

    private int id;
    private int edificioId;
    private String edificioNombre;
    private String codigo;
    private String nombre;
    private String tipo;
    private int capacidad;
    private boolean tieneCanon;
    private boolean tieneClima;
    private boolean tienePantallas;
    private boolean tieneMesas;
    private boolean tieneMesabancos;
    private boolean tieneSillas;
    private String imagenRuta;

    public Aula() {}

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }

    public int getEdificioId() { return edificioId; }
    public void setEdificioId(int edificioId) { this.edificioId = edificioId; }

    public String getEdificioNombre() { return edificioNombre; }
    public void setEdificioNombre(String edificioNombre) { this.edificioNombre = edificioNombre; }

    public String getCodigo() { return codigo; }
    public void setCodigo(String codigo) { this.codigo = codigo; }

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }

    public int getCapacidad() { return capacidad; }
    public void setCapacidad(int capacidad) { this.capacidad = capacidad; }

    public boolean isTieneCanon() { return tieneCanon; }
    public void setTieneCanon(boolean tieneCanon) { this.tieneCanon = tieneCanon; }

    public boolean isTieneClima() { return tieneClima; }
    public void setTieneClima(boolean tieneClima) { this.tieneClima = tieneClima; }

    public boolean isTienePantallas() { return tienePantallas; }
    public void setTienePantallas(boolean tienePantallas) { this.tienePantallas = tienePantallas; }

    public boolean isTieneMesas() { return tieneMesas; }
    public void setTieneMesas(boolean tieneMesas) { this.tieneMesas = tieneMesas; }

    public boolean isTieneMesabancos() { return tieneMesabancos; }
    public void setTieneMesabancos(boolean tieneMesabancos) { this.tieneMesabancos = tieneMesabancos; }

    public boolean isTieneSillas() { return tieneSillas; }
    public void setTieneSillas(boolean tieneSillas) { this.tieneSillas = tieneSillas; }

    public String getImagenRuta() { return imagenRuta; }
    public void setImagenRuta(String imagenRuta) { this.imagenRuta = imagenRuta; }
}
