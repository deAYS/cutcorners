package config

import (
	"encoding/json"
	"log"
	"os"
)

type Config struct {
	Name string `json:"name"`
	Port int    `json:"port"`
}

func Save(path string, cfg Config) error {
	data, err := json.Marshal(cfg)
	if err != nil {
		return err
	}
	if err := os.WriteFile(path, data, 0o600); err != nil {
		log.Printf("config: failed to write %s: %v", path, err)
	}
	return nil
}
