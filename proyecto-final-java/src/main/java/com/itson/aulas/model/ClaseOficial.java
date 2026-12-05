package com.itson.aulas.model;

import java.io.Serializable;

/**
 * JavaBean que representa una clase oficial recurrente asignada a un aula.
 */
public class ClaseOficial implements Serializable {
    private static final long serialVersionUID = 1L;

    private int id;
    private int aulaId;
    private String aulaNombre;
    private String codigoOrigen;
    private String materia;
    private String docente;
    private String nrc;
    private String carrera;
    private String diaSemana;
    private String horaInicio;
    private String horaFin;

    public ClaseOficial() {}

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }

    public int getAulaId() { return aulaId; }
    public void setAulaId(int aulaId) { this.aulaId = aulaId; }

    public String getAulaNombre() { return aulaNombre; }
    public void setAulaNombre(String aulaNombre) { this.aulaNombre = aulaNombre; }

    public String getCodigoOrigen() { return codigoOrigen; }
    public void setCodigoOrigen(String codigoOrigen) { this.codigoOrigen = codigoOrigen; }

    public String getMateria() { return materia; }
    public void setMateria(String materia) { this.materia = materia; }

    public String getDocente() { return docente; }
    public void setDocente(String docente) { this.docente = docente; }

    public String getNrc() { return nrc; }
    public void setNrc(String nrc) { this.nrc = nrc; }

    public String getCarrera() { return carrera; }
    public void setCarrera(String carrera) { this.carrera = carrera; }

    public String getDiaSemana() { return diaSemana; }
    public void setDiaSemana(String diaSemana) { this.diaSemana = diaSemana; }

    public String getHoraInicio() { return horaInicio; }
    public void setHoraInicio(String horaInicio) { this.horaInicio = horaInicio; }

    public String getHoraFin() { return horaFin; }
    public void setHoraFin(String horaFin) { this.horaFin = horaFin; }
}
