package com.eci.blueprints.rt;

import com.eci.blueprints.rt.dto.*;
import com.eci.blueprints.rt.model.Blueprint;
import com.eci.blueprints.rt.service.BlueprintService;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@Controller
@CrossOrigin(origins = "*")
public class BlueprintController {

  private final SimpMessagingTemplate template;
  private final BlueprintService service;

  public BlueprintController(SimpMessagingTemplate template, BlueprintService service) {
    this.template = template;
    this.service = service;
  }

  @MessageMapping("/draw")
  public void onDraw(DrawEvent evt) {
    service.addPoint(evt.author(), evt.name(), evt.point());
    Blueprint bp = service.get(evt.author(), evt.name());
    if (bp != null) {
      BlueprintUpdate upd = new BlueprintUpdate(bp.getAuthor(), bp.getName(), bp.getPoints());
      template.convertAndSend("/topic/blueprints." + evt.author() + "." + evt.name(), upd);
    }
  }

  @ResponseBody
  @GetMapping("/api/blueprints")
  public ResponseEntity<?> getByAuthor(@RequestParam String author) {
    List<Blueprint> bps = service.getByAuthor(author);
    int total = bps.stream().mapToInt(bp -> bp.getPoints().size()).sum();
    return ResponseEntity.ok(Map.of("blueprints", bps, "totalPoints", total));
  }

  @ResponseBody
  @GetMapping("/api/blueprints/{author}/{name}")
  public ResponseEntity<Blueprint> get(@PathVariable String author, @PathVariable String name) {
    Blueprint bp = service.get(author, name);
    return bp != null ? ResponseEntity.ok(bp) : ResponseEntity.notFound().build();
  }

  @ResponseBody
  @PostMapping("/api/blueprints")
  public ResponseEntity<Blueprint> create(@RequestBody Blueprint bp) {
    service.create(bp);
    return ResponseEntity.ok(bp);
  }

  @ResponseBody
  @PutMapping("/api/blueprints/{author}/{name}")
  public ResponseEntity<Blueprint> update(@PathVariable String author, @PathVariable String name, @RequestBody Blueprint bp) {
    service.update(author, name, bp);
    return ResponseEntity.ok(bp);
  }

  @ResponseBody
  @DeleteMapping("/api/blueprints/{author}/{name}")
  public ResponseEntity<Void> delete(@PathVariable String author, @PathVariable String name) {
    service.delete(author, name);
    return ResponseEntity.ok().build();
  }
}
