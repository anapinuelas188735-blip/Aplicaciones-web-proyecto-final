package com.itson.aulas.model;

import java.io.Serializable;

/**
 * JavaBean que representa un apartado temporal de aula realizado por un usuario.
 */
public class Apartado implements Serializable {
    private static final long serialVersionUID = 1L;

    private int id;
    private int aulaId;
    private String aulaNombre;
    private int usuarioId;
    private String solicitante;
    private String correoSolicitante;
    private String tecnicoResponsable;
    private String fecha;
    private String horaInicio;
    private String horaFin;
    private String tipoEvento;
    private boolean requiereSoporteAv;
    private String motivo;
    private String archivoAdjunto;
    private String estado;

    public Apartado() {}

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }

    public int getAulaId() { return aulaId; }
    public void setAulaId(int aulaId) { this.aulaId = aulaId; }

    public String getAulaNombre() { return aulaNombre; }
    public void setAulaNombre(String aulaNombre) { this.aulaNombre = aulaNombre; }

    public int getUsuarioId() { return usuarioId; }
    public void setUsuarioId(int usuarioId) { this.usuarioId = usuarioId; }

    public String getSolicitante() { return solicitante; }
    public void setSolicitante(String solicitante) { this.solicitante = solicitante; }

    public String getCorreoSolicitante() { return correoSolicitante; }
    public void setCorreoSolicitante(String correoSolicitante) { this.correoSolicitante = correoSolicitante; }

    public String getTecnicoResponsable() { return tecnicoResponsable; }
    public void setTecnicoResponsable(String tecnicoResponsable) { this.tecnicoResponsable = tecnicoResponsable; }

    public String getFecha() { return fecha; }
    public void setFecha(String fecha) { this.fecha = fecha; }

    public String getHoraInicio() { return horaInicio; }
    public void setHoraInicio(String horaInicio) { this.horaInicio = horaInicio; }

    public String getHoraFin() { return horaFin; }
    public void setHoraFin(String horaFin) { this.horaFin = horaFin; }

    public String getTipoEvento() { return tipoEvento; }
    public void setTipoEvento(String tipoEvento) { this.tipoEvento = tipoEvento; }

    public boolean isRequiereSoporteAv() { return requiereSoporteAv; }
    public void setRequiereSoporteAv(boolean requiereSoporteAv) { this.requiereSoporteAv = requiereSoporteAv; }

    public String getMotivo() { return motivo; }
    public void setMotivo(String motivo) { this.motivo = motivo; }

    public String getArchivoAdjunto() { return archivoAdjunto; }
    public void setArchivoAdjunto(String archivoAdjunto) { this.archivoAdjunto = archivoAdjunto; }

    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
}
