package br.com.mypet.model;

import br.com.mypet.model.converter.LocalDateIsoConverter;
import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
public class Peso {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Convert(converter = LocalDateIsoConverter.class)
    private LocalDate data;
    private Double valor;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public LocalDate getData() { return data; }
    public void setData(LocalDate data) { this.data = data; }

    public Double getValor() { return valor; }
    public void setValor(Double valor) { this.valor = valor; }
}