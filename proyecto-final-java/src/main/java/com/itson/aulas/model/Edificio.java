package com.itson.aulas.model;

import java.io.Serializable;

/**
 * JavaBean que representa un edificio universitario.
 */
public class Edificio implements Serializable {
    private static final long serialVersionUID = 1L;

    private int id;
    private String nombre;
    private int ordenVisual;
    private String descripcion;

    public Edificio() {}

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public int getOrdenVisual() { return ordenVisual; }
    public void setOrdenVisual(int ordenVisual) { this.ordenVisual = ordenVisual; }

    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
}
