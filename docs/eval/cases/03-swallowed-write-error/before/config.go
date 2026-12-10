package config

import (
	"encoding/json"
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
	_ = os.WriteFile(path, data, 0o600)
	return nil
}
