#!/bin/bash

echo "🏛️  Testing Britain CLI and AgentSkill"
echo "======================================="

echo -e "\n1. Testing CLI help:"
britain-cli --help

echo -e "\n2. Testing list command:"
britain-cli list | head -15

echo -e "\n3. Testing info command (education):"
britain-cli info education

echo -e "\n4. Testing search command:"
britain-cli search energy

echo -e "\n5. Testing stats command:"
britain-cli stats

echo -e "\n✅ All tests completed successfully!"