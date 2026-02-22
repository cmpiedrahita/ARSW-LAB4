package com.eci.blueprints.rt.service;

import com.eci.blueprints.rt.dto.Point;
import com.eci.blueprints.rt.model.Blueprint;
import org.springframework.stereotype.Service;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class BlueprintService {
  private final Map<String, Blueprint> store = new ConcurrentHashMap<>();

  public BlueprintService() {
    store.put("juan:plano-1", new Blueprint("juan", "plano-1", List.of(new Point(10,10), new Point(40,50))));
    store.put("maria:casa", new Blueprint("maria", "casa", List.of(new Point(20,20), new Point(60,80))));
  }

  public List<Blueprint> getByAuthor(String author) {
    return store.values().stream()
      .filter(bp -> bp.getAuthor().equals(author))
      .collect(Collectors.toList());
  }

  public Blueprint get(String author, String name) {
    return store.get(author + ":" + name);
  }

  public void create(Blueprint bp) {
    store.put(bp.getAuthor() + ":" + bp.getName(), bp);
  }

  public void update(String author, String name, Blueprint bp) {
    store.put(author + ":" + name, bp);
  }

  public void delete(String author, String name) {
    store.remove(author + ":" + name);
  }

  public void addPoint(String author, String name, Point point) {
    Blueprint bp = get(author, name);
    if (bp != null) bp.addPoint(point);
  }
}
