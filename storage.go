package main

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"os"
)

type Storage struct {
	Filepath string
}

type Account struct {
	Id     string `json:"id"`
	Issuer string `json:"issuer"`
	Email  string `json:"email"`
	Secret string `json:"secret"`
}

func (s *Storage) GetAccounts() ([]Account, error) {
	data, err := os.ReadFile(s.Filepath)
	if err != nil {
		if os.IsNotExist(err) {
			return []Account{}, nil
		}

		return []Account{}, err
	}

	accounts := []Account{}
	err = json.Unmarshal(data, &accounts)

	return accounts, err
}

func generateId() string {
	b := make([]byte, 8)
	rand.Read(b)

	return hex.EncodeToString(b)
}

func (s *Storage) AddAccount(a Account) error {
	accounts, err := s.GetAccounts()
	if err != nil {
		return err
	}

	a.Id = generateId()
	accounts = append(accounts, a)

	return s.save(accounts)
}

func (s *Storage) DeleteAccount(id string) error {
	accounts, err := s.GetAccounts()
	if err != nil {
		return err
	}

	filtered := []Account{}
	for _, acc := range accounts {
		if acc.Id != id {
			filtered = append(filtered, acc)
		}
	}

	return s.save(filtered)
}

func (s *Storage) save(accounts []Account) error {
	data, err := json.Marshal(accounts)
	if err != nil {
		return err
	}

	return os.WriteFile(s.Filepath, data, 0x600)
}
