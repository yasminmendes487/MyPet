package br.com.mypet.model;

import br.com.mypet.model.converter.LocalDateIsoConverter;
import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
public class Cuidado {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String tipo;
    private String descricao;

    @Convert(converter = LocalDateIsoConverter.class)
    private LocalDate data;

    @Convert(converter = LocalDateIsoConverter.class)
    private LocalDate proxima;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }

    public String getDescricao() { return descricao; }
    public void setDescricao(String descricao) { this.descricao = descricao; }

    public LocalDate getData() { return data; }
    public void setData(LocalDate data) { this.data = data; }

    public LocalDate getProxima() { return proxima; }
    public void setProxima(LocalDate proxima) { this.proxima = proxima; }
}